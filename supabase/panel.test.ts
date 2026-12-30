import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { crearBase, crearPedidoDePrueba } from "./base-de-prueba";

const MAIL = "admin@example.com";

const leerPanel = () =>
  readFileSync(new URL("./migrations/0010_panel.sql", import.meta.url), "utf8");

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

const pedirCodigo = (codigo: string, mail = MAIL) =>
  valor<boolean>("select pedir_codigo($1, $2)", [mail, codigo]);

const usarCodigo = (codigo: string, token = "token") =>
  valor<boolean>("select usar_codigo($1, $2, $3)", [MAIL, codigo, token]);

const contar = (tabla: string) => valor<number>(`select count(*)::integer from ${tabla}`);

describe("ingreso con código", () => {
  test("el código correcto abre una sesión y no sirve dos veces", async () => {
    await pedirCodigo("correcto");
    expect(await usarCodigo("correcto")).toBe(true);
    const { rows } = await db.query("select token_hash, mail from admin_sesiones");
    expect(rows).toEqual([{ token_hash: "token", mail: MAIL }]);
    expect(await usarCodigo("correcto", "otro token")).toBe(false);
    expect(await contar("admin_sesiones")).toBe(1);
  });

  test("solo vale el último código pedido", async () => {
    await pedirCodigo("primero");
    await pedirCodigo("segundo");
    expect(await usarCodigo("primero")).toBe(false);
    expect(await contar("admin_sesiones")).toBe(0);
  });

  test("después de 5 intentos mal, el correcto tampoco entra", async () => {
    await pedirCodigo("correcto");
    for (let intento = 0; intento < 5; intento++) {
      expect(await usarCodigo("mal")).toBe(false);
    }
    expect(await usarCodigo("correcto")).toBe(false);
  });

  test("un código de hace 11 minutos ya venció", async () => {
    await pedirCodigo("correcto");
    await db.query("update admin_codigos set creado_en = now() - interval '11 minutes'");
    expect(await usarCodigo("correcto")).toBe(false);
  });

  test("el sexto pedido en una hora se rechaza, sin frenar a otro mail", async () => {
    for (let pedido = 0; pedido < 5; pedido++) {
      expect(await pedirCodigo(`codigo ${pedido}`)).toBe(true);
    }
    expect(await pedirCodigo("sexto")).toBe(false);
    expect(await pedirCodigo("sexto", "otro@example.com")).toBe(true);
  });
});

// El producto 1 del seed tiene las opciones 1, 2 y 3. La 4 es del producto 2.
const PRODUCTO = {
  id: 1,
  marca: "Star Nutrition",
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoria_id: 1,
  descripcion: "Texto de prueba.",
  imagen: null,
  gramos_scoop: null,
  activo: true,
};

const OPCION = {
  id: 1 as number | null,
  sabor: "Chocolate",
  tamano: "1 kg",
  gramos: 1000,
  precio: 50000,
  precio_oferta: null,
  stock: 6,
  imagen: null,
  activo: true,
};

const guardar = (producto: object, opciones: object[]) =>
  valor<number>("select guardar_producto($1::jsonb, $2::jsonb)", [
    JSON.stringify(producto),
    JSON.stringify(opciones),
  ]);

const fotosDe = (id: number) =>
  valor<string[]>("select fotos from productos where id = $1", [id]);

describe("guardar_producto", () => {
  test("crea el producto y reusa la marca aunque cambien las mayúsculas", async () => {
    const id = await guardar({ ...PRODUCTO, id: null, marca: "ena sport" }, [
      { ...OPCION, id: null, stock: 7 },
    ]);
    expect(await contar("marcas")).toBe(6);
    const { rows } = await db.query(
      `select m.nombre as marca, v.stock from productos p
       join marcas m on m.id = p.marca_id
       join variantes v on v.producto_id = p.id
       where p.id = $1`,
      [id],
    );
    expect(rows).toEqual([{ marca: "ENA Sport", stock: 7 }]);
  });

  test.each([
    ["igual", {}],
    ["con otras mayúsculas", { marca: "MARCA NUEVA", submarca: "LÍNEA", nombre: "PRODUCTO ÁCIDO" }],
  ])("al crear no acepta un producto repetido: %s", async (_, cambios) => {
    const nuevo = {
      ...PRODUCTO,
      id: null,
      marca: "Marca nueva",
      submarca: "Línea",
      nombre: "Producto ácido",
    };
    await guardar(nuevo, [{ ...OPCION, id: null }]);
    await expect(
      guardar({ ...nuevo, ...cambios }, [{ ...OPCION, id: null }]),
    ).rejects.toMatchObject({ code: "PR001" });
    expect(await contar("productos")).toBe(12);
  });

  test("la línea vacía cuenta como igual, sea NULL o texto vacío", async () => {
    const nuevo = { ...PRODUCTO, id: null, marca: "Marca nueva", submarca: null, nombre: "Uno" };
    const id = await guardar(nuevo, [{ ...OPCION, id: null }]);
    await db.query("update productos set submarca = '' where id = $1", [id]);
    await expect(guardar(nuevo, [{ ...OPCION, id: null }])).rejects.toMatchObject({
      code: "PR001",
    });
  });

  test.each([
    ["otra línea", { submarca: "Otra" }],
    ["otra marca", { marca: "Otra marca" }],
    ["otro nombre", { nombre: "Otro" }],
  ])("con %s se crea", async (_, cambios) => {
    const nuevo = { ...PRODUCTO, id: null, marca: "Marca nueva", submarca: null, nombre: "Uno" };
    await guardar(nuevo, [{ ...OPCION, id: null }]);
    await guardar({ ...nuevo, ...cambios }, [{ ...OPCION, id: null }]);
    expect(await contar("productos")).toBe(13);
  });

  test("los espacios de más en la base no crean otra marca ni esconden un repetido", async () => {
    const nuevo = {
      ...PRODUCTO,
      id: null,
      marca: "Marca nueva",
      submarca: "Línea",
      nombre: "Uno",
    };
    const id = await guardar(nuevo, [{ ...OPCION, id: null }]);
    await db.exec("reset role");
    await db.exec("update marcas set nombre = ' Marca nueva ' where nombre = 'Marca nueva'");
    await db.exec("set role service_role");
    await db.query("update productos set submarca = 'Línea ', nombre = ' Uno ' where id = $1", [id]);

    await expect(guardar(nuevo, [{ ...OPCION, id: null }])).rejects.toMatchObject({
      code: "PR001",
    });
    await guardar({ ...nuevo, nombre: "Dos" }, [{ ...OPCION, id: null }]);
    expect(await contar("marcas")).toBe(7);
  });

  test("editar un producto repetido sigue funcionando", async () => {
    const nuevo = { ...PRODUCTO, id: null, marca: "Marca nueva", submarca: null, nombre: "Uno" };
    await guardar(nuevo, [{ ...OPCION, id: null }]);
    const id = await guardar({ ...nuevo, nombre: "Dos" }, [{ ...OPCION, id: null }]);
    const { rows } = await db.query<{ id: number }>(
      "select id::integer as id from variantes where producto_id = $1",
      [id],
    );
    await guardar({ ...nuevo, id }, [{ ...OPCION, id: rows[0].id, precio: 60000 }]);
    expect(await valor("select nombre from productos where id = $1", [id])).toBe("Uno");
  });

  test("al editar una opción cambia el precio y no toca el stock", async () => {
    await guardar(PRODUCTO, [{ ...OPCION, precio: 55000, stock: 99 }]);
    const { rows } = await db.query("select precio, stock from variantes where id = 1");
    expect(rows).toEqual([{ precio: 55000, stock: 6 }]);
  });

  test("no acepta dos opciones con el mismo sabor y tamaño", async () => {
    await expect(guardar(PRODUCTO, [{ ...OPCION, id: null }])).rejects.toMatchObject({
      code: "23505",
    });
  });

  test("deja intercambiar los sabores de dos opciones", async () => {
    await guardar(PRODUCTO, [
      { ...OPCION, sabor: "Vainilla" },
      { ...OPCION, id: 2, sabor: "Chocolate" },
    ]);
    const { rows } = await db.query("select sabor from variantes where id in (1, 2) order by id");
    expect(rows).toEqual([{ sabor: "Vainilla" }, { sabor: "Chocolate" }]);
  });

  test("con una opción de otro producto no guarda nada", async () => {
    await expect(
      guardar({ ...PRODUCTO, marca: "Marca nueva" }, [
        { ...OPCION, precio: 55000 },
        { ...OPCION, id: 4, precio: 1 },
      ]),
    ).rejects.toThrow("Hay una opción de otro producto");
    expect(await contar("marcas")).toBe(6);
    expect(await valor("select precio from variantes where id = 1")).toBe(50000);
    expect(await valor("select precio from variantes where id = 4")).toBe(42000);
  });

  test("un producto sin opciones no se guarda", async () => {
    await expect(guardar({ ...PRODUCTO, id: null, marca: "Marca nueva" }, [])).rejects.toThrow(
      "El producto no tiene opciones",
    );
    expect(await contar("marcas")).toBe(6);
    expect(await contar("productos")).toBe(11);
  });

  test("guarda las fotos extra en su orden, y las reemplaza al volver a guardar", async () => {
    await guardar({ ...PRODUCTO, fotos: ["b", "a", "c"] }, [OPCION]);
    expect(await fotosDe(1)).toEqual(["b", "a", "c"]);
    await guardar({ ...PRODUCTO, fotos: ["c"] }, [OPCION]);
    expect(await fotosDe(1)).toEqual(["c"]);
    await guardar({ ...PRODUCTO, fotos: [] }, [OPCION]);
    expect(await fotosDe(1)).toEqual([]);
  });

  test("la versión anterior del panel no envía fotos: no se tocan", async () => {
    await guardar({ ...PRODUCTO, fotos: ["a"] }, [OPCION]);
    await guardar(PRODUCTO, [OPCION]);
    expect(await fotosDe(1)).toEqual(["a"]);
  });

  test("un producto nuevo guarda sus fotos extra, o queda sin ninguna", async () => {
    const nuevo = { ...PRODUCTO, id: null };
    const opciones = [{ ...OPCION, id: null }];
    const con = await guardar({ ...nuevo, nombre: "Con fotos", fotos: ["a"] }, opciones);
    const sin = await guardar({ ...nuevo, nombre: "Sin fotos" }, opciones);
    expect(await fotosDe(con)).toEqual(["a"]);
    expect(await fotosDe(sin)).toEqual([]);
  });

  test("más de 4 fotos extra se rechazan", async () => {
    await expect(
      guardar({ ...PRODUCTO, fotos: ["a", "b", "c", "d", "e"] }, [OPCION]),
    ).rejects.toMatchObject({ code: "23514" });
  });
});

describe("permisos", () => {
  test("la tienda marca un pedido pagado y el stock baja", async () => {
    const id = await crearPedidoDePrueba(db, [[1, 2]]);
    await db.query("update pedidos set estado = 'pagado' where id = $1", [id]);
    expect(await valor("select stock from variantes where id = 1")).toBe(4);
    expect(await valor("select descontado from pedido_items where pedido_id = $1", [id])).toBe(2);
  });

  test.each([
    "update pedidos set total = 0",
    "update pedidos set stock_descontado = false",
    "update categorias set nombre = 'x'",
    "delete from pedidos",
    "delete from variantes",
    "delete from productos",
    "delete from clientes",
  ])("la tienda no puede: %s", async (sql) => {
    await expect(db.query(sql)).rejects.toMatchObject({ code: "42501" });
  });

  test("la clave pública no puede leer las sesiones", async () => {
    await db.exec("set role anon");
    await expect(db.query("select * from admin_sesiones")).rejects.toMatchObject({
      code: "42501",
    });
  });

  // Llamarlas no alcanza para probarlo: sin el revoke, igual fallarían al tocar las tablas.
  test.each(["pedir_codigo(text,text)", "usar_codigo(text,text,text)", "guardar_producto(jsonb,jsonb)"])(
    "la clave pública no puede ejecutar %s",
    async (funcion) => {
      const { rows } = await db.query(
        `select rol, has_function_privilege(rol, $1, 'execute') as puede
         from unnest(array['anon', 'authenticated']) as rol`,
        [funcion],
      );
      expect(rows).toEqual([
        { rol: "anon", puede: false },
        { rol: "authenticated", puede: false },
      ]);
    },
  );

  test("correr 0010 otra vez no falla", async () => {
    await db.exec("reset role");
    await db.exec(leerPanel());
  });

  test("quita lo que la tienda hubiera recibido de más", async () => {
    const abierta = await crearBase("0009_stock_de_pedidos.sql");
    try {
      await abierta.exec("grant all on all tables in schema public to service_role");
      await abierta.exec(leerPanel());
      await abierta.exec("set role service_role");
      // Guardar y cobrar un pedido tienen que seguir andando.
      const id = await crearPedidoDePrueba(abierta, [[1, 2]]);
      await abierta.query("update pedidos set estado = 'pagado' where id = $1", [id]);
      for (const sql of [
        "delete from pedidos",
        "update pedidos set total = 0",
        "update pedido_items set cantidad = 1",
        "update categorias set nombre = 'x'",
        "update marcas set nombre = 'x'",
        "delete from config",
        "truncate variantes cascade",
      ]) {
        await expect(abierta.query(sql), sql).rejects.toMatchObject({ code: "42501" });
      }
    } finally {
      await abierta.close();
    }
  }, 30_000);
});
