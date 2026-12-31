import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { crearBase, crearPedidoDePrueba } from "./base-de-prueba";

const MAIL = "uno@example.com";

// Armar la base es lo lento: se arma una vez y cada test usa su propia copia.
let original: PGlite;
let db: PGlite;

beforeAll(async () => {
  original = await crearBase();
}, 30_000);

beforeEach(async () => {
  db = (await original.clone()) as PGlite;
  // El mismo rol con el que entra la tienda.
  await db.exec("set role service_role");
});

afterEach(() => db.close());
afterAll(() => original.close());

async function valor<T>(sql: string, parametros: unknown[] = []): Promise<T> {
  const { rows } = await db.query<Record<string, T>>(sql, parametros);
  return Object.values(rows[0])[0];
}

const contar = (tabla: string) => valor<number>(`select count(*)::integer from ${tabla}`);

describe("topes", () => {
  const permitir = (clave: string) => valor<boolean>("select permitir($1, 20, 60)", [clave]);
  /** La tienda no puede cambiar lo anotado: el tiempo lo corre el test. */
  const correrA = (hace: string) =>
    db.exec(`reset role; update limites set creado_en = now() - interval '${hace}'; set role service_role`);

  test("deja pasar 20 en una hora y frena el 21, sin frenar a otro", async () => {
    for (let i = 0; i < 20; i++) expect(await permitir("a")).toBe(true);
    expect(await permitir("a")).toBe(false);
    expect(await permitir("b")).toBe(true);
  });

  test("pasada la hora vuelve a dejar, y lo de hace más de un día se borra", async () => {
    for (let i = 0; i < 20; i++) await permitir("a");
    await correrA("61 minutes");
    expect(await permitir("a")).toBe(true);
    await correrA("25 hours");
    await permitir("b");
    expect(await contar("limites")).toBe(1);
  });
});

describe("pedir_codigo_cliente", () => {
  const pedir = (mail: string, tope = 40) =>
    valor<string>("select pedir_codigo_cliente($1, 'h', $2)", [mail, tope]);
  const pasarUnaHora = () =>
    db.query("update cliente_codigos set creado_en = creado_en - interval '61 minutes'");

  test("3 códigos por hora y 10 por día para cada mail", async () => {
    for (let i = 0; i < 10; i++) {
      if (i > 0 && i % 3 === 0) {
        expect(await pedir(MAIL)).toBe("hora");
        await pasarUnaHora();
      }
      expect(await pedir(MAIL)).toBe("ok");
    }
    await pasarUnaHora();
    expect(await pedir(MAIL)).toBe("dia");
    expect(await pedir("dos@example.com")).toBe("ok");
  });

  test("el tope entre todos", async () => {
    await pedir(MAIL, 2);
    await pedir("dos@example.com", 2);
    expect(await pedir("tres@example.com", 2)).toBe("total");
  });

  test("al otro día se puede de nuevo, y los códigos viejos se borran", async () => {
    await pedir(MAIL, 1);
    expect(await pedir("dos@example.com", 1)).toBe("total");
    await db.query("update cliente_codigos set creado_en = now() - interval '25 hours'");
    expect(await pedir("dos@example.com", 1)).toBe("ok");
    expect(await contar("cliente_codigos")).toBe(1);
  });
});

describe("usar_codigo_cliente", () => {
  const pedir = (codigo: string, mail = MAIL) =>
    valor<string>("select pedir_codigo_cliente($1, $2, 40)", [mail, codigo]);
  const usar = (codigo: string, token = "token", mail = MAIL) =>
    valor<boolean>("select usar_codigo_cliente($1, $2, $3)", [mail, codigo, token]);

  test("el código abre una sesión de ese mail, una sola vez", async () => {
    await pedir("correcto");
    expect(await usar("correcto", "token", "dos@example.com")).toBe(false);
    expect(await usar("correcto")).toBe(true);
    const { rows } = await db.query(
      `select token_hash, mail, round(extract(epoch from vence_en - now()) / 86400)::integer as dias
       from cliente_sesiones`,
    );
    expect(rows).toEqual([{ token_hash: "token", mail: MAIL, dias: 400 }]);
    expect(await usar("correcto", "otro token")).toBe(false);
    expect(await contar("cliente_sesiones")).toBe(1);
  });

  test("solo vale el último código pedido", async () => {
    await pedir("primero");
    await pedir("segundo");
    expect(await usar("primero")).toBe(false);
    expect(await usar("segundo")).toBe(true);
  });

  test("se bloquea tras 5 intentos", async () => {
    await pedir("correcto");
    for (let intento = 0; intento < 5; intento++) expect(await usar("mal")).toBe(false);
    expect(await usar("correcto")).toBe(false);
  });

  test("vence a los 11 minutos", async () => {
    await pedir("correcto");
    await db.query("update cliente_codigos set creado_en = now() - interval '11 minutes'");
    expect(await usar("correcto")).toBe(false);
  });

  test("al entrar se borran las sesiones vencidas", async () => {
    await pedir("a");
    await usar("a", "vieja");
    await db.query("update cliente_sesiones set vence_en = now() - interval '1 minute'");
    await pedir("b");
    await usar("b", "nueva");
    expect(await valor("select token_hash from cliente_sesiones")).toBe("nueva");
  });

  test("un código del panel no abre una cuenta, ni al revés", async () => {
    await db.query("select pedir_codigo($1, 'del panel')", [MAIL]);
    expect(await usar("del panel")).toBe(false);
    await pedir("de cliente");
    expect(await valor("select usar_codigo($1, 'de cliente', 't')", [MAIL])).toBe(false);
  });
});

describe("cancelar un pedido propio", () => {
  test("cancelar uno pendiente no cambia el stock", async () => {
    const id = await crearPedidoDePrueba(db, [[1, 2]]);
    const stock = await valor("select stock from variantes where id = 1");
    expect(await valor("select cancelado_por_cliente from pedidos where id = $1", [id])).toBe(false);
    await db.query(
      "update pedidos set estado = 'cancelado', cancelado_por_cliente = true where id = $1",
      [id],
    );
    expect(await valor("select stock from variantes where id = 1")).toBe(stock);
  });

  test("los demás datos del pedido siguen sin poder cambiarse", async () => {
    await expect(db.query("update pedidos set total = 0")).rejects.toMatchObject({ code: "42501" });
  });
});

describe("permisos", () => {
  test.each(["limites", "cliente_codigos", "cliente_sesiones"])(
    "la clave pública no puede leer %s",
    async (tabla) => {
      expect(
        await valor("select relrowsecurity from pg_class where oid = $1::regclass", [tabla]),
      ).toBe(true);
      await db.exec("set role anon");
      await expect(db.query(`select * from ${tabla}`)).rejects.toMatchObject({ code: "42501" });
    },
  );

  // Llamarlas no alcanza para probarlo: sin el revoke, igual fallarían al tocar las tablas.
  test.each([
    "permitir(text,integer,integer)",
    "pedir_codigo_cliente(text,text,integer)",
    "usar_codigo_cliente(text,text,text)",
  ])("la clave pública no puede ejecutar %s", async (funcion) => {
    const { rows } = await db.query(
      `select rol, has_function_privilege(rol, $1, 'execute') as puede
       from unnest(array['anon', 'authenticated']) as rol`,
      [funcion],
    );
    expect(rows).toEqual([
      { rol: "anon", puede: false },
      { rol: "authenticated", puede: false },
    ]);
  });

  test("correr 0012 otra vez no falla", async () => {
    await db.exec("reset role");
    await db.exec(
      readFileSync(new URL("./migrations/0012_cuentas.sql", import.meta.url), "utf8"),
    );
  });
});
