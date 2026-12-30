// Guardar un producto contra un Postgres de verdad, como lo hacen dos teléfonos a la vez.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { crearBase, crearPedidoDePrueba } from "@/supabase/base-de-prueba";

const { base, guardados } = vi.hoisted(() => ({
  base: {} as { db: PGlite },
  /** Cuántas veces se escribió. */
  guardados: vi.fn(),
}));

// Lo que usa el panel de supabase-js para leer y guardar un producto.
vi.mock("@/lib/supabase", () => {
  const una = async (sql: string, parametros: unknown[]) => {
    const { rows } = await base.db.query<{ valor: unknown }>(sql, parametros);
    return { data: rows[0]?.valor ?? null, error: null };
  };
  const leer = (id: number) =>
    una(
      `select to_jsonb(p) || jsonb_build_object(
         'marcas', jsonb_build_object('nombre', m.nombre),
         'categorias', jsonb_build_object('nombre', c.nombre, 'orden', c.orden),
         'variantes', (select jsonb_agg(to_jsonb(v)) from variantes v where v.producto_id = p.id)
       ) as valor
       from productos p
       join marcas m on m.id = p.marca_id
       join categorias c on c.id = p.categoria_id
       where p.id = $1`,
      [id],
    );
  return {
    getSupabase: () => ({
      from: () => ({
        select: () => ({ eq: (_: string, id: number) => ({ maybeSingle: () => leer(id) }) }),
      }),
      rpc: (_: string, datos: { p_producto: object; p_variantes: object[] }) => {
        guardados();
        return una("select guardar_producto($1::jsonb, $2::jsonb) as valor", [
          JSON.stringify(datos.p_producto),
          JSON.stringify(datos.p_variantes),
        ]);
      },
    }),
  };
});
vi.mock("@/lib/admin/sesion", () => ({ leerAdmin: async () => "admin@example.com" }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { aValores, opcionNueva } from "@/lib/admin/formulario";
import { leerProducto, type ProductoConVersion } from "@/lib/admin/productos";
import { guardarProductoAdmin } from "./acciones";

const CAMBIADO = {
  ok: false,
  error: "Este producto cambió desde que lo abriste. Recargá la página para ver cómo quedó.",
};

beforeAll(async () => {
  base.db = await crearBase();
}, 30_000);

beforeEach(() => vi.clearAllMocks());

afterAll(() => base.db.close());

// Con el seed, el producto 1 tiene las opciones 1, 2 y 3.
const abrir = async () => (await leerProducto(1))!;

/** Lo que manda el formulario. `cambios` va en la primera opción. */
const enForm = (producto: ProductoConVersion, cambios: object = {}) => {
  const valores = aValores(producto);
  const [primera, ...demas] = valores.opciones;
  return {
    ...valores,
    opciones: [{ ...primera, ...cambios }, ...demas],
    version: producto.version,
  };
};

async function guardar(entrada: object): Promise<ProductoConVersion> {
  const respuesta = await guardarProductoAdmin(entrada);
  if (!respuesta.ok) throw new Error(respuesta.error);
  return respuesta.datos;
}

test("un formulario viejo no vuelve atrás el precio que se cambió desde otro lado", async () => {
  const viejo = await abrir();
  await guardar(enForm(await abrir(), { precio: "61.000", activo: false }));
  guardados.mockClear();

  expect(await guardarProductoAdmin({ ...enForm(viejo), descripcion: "Otra" })).toEqual(CAMBIADO);
  expect(guardados).not.toHaveBeenCalled();
  expect((await abrir()).opciones.find((o) => o.id === viejo.opciones[0].id)).toMatchObject({
    precio: 61000,
    activo: false,
  });
});

test("las fotos extra se guardan en su orden, y un formulario viejo no las pisa", async () => {
  const foto = (nombre: string) =>
    `https://abc.supabase.co/storage/v1/object/public/productos/${nombre}.webp`;
  const viejo = await abrir();
  const fotos = [foto("dorso"), foto("abierto")];
  expect(await guardar({ ...enForm(viejo), fotos })).toMatchObject({ fotos });

  expect(await guardarProductoAdmin({ ...enForm(viejo), fotos: [foto("otra")] })).toEqual(CAMBIADO);
  expect((await abrir()).fotos).toEqual(fotos);
});

test("una venta en el medio no molesta, y el stock no se pisa", async () => {
  const abierto = await abrir();
  const opcion = abierto.opciones[0];
  const pedido = await crearPedidoDePrueba(base.db, [[opcion.id, 1]]);
  await base.db.query("update pedidos set estado = 'pagado' where id = $1", [pedido]);

  const guardado = await guardar(enForm(abierto, { precio: "62.000" }));
  expect(guardado.opciones.find((o) => o.id === opcion.id)).toMatchObject({
    precio: 62000,
    stock: opcion.stock - 1,
  });
});

test("el reintento después de un corte de señal sigue como guardado, sin escribir otra vez", async () => {
  const formulario = enForm(await abrir(), { precio: "63.000" });
  const entrada = {
    ...formulario,
    // La base deja la marca como estaba escrita.
    marca: formulario.marca.toUpperCase(),
    gramosScoop: "32,5",
    descripcion: " Dos\nrenglones. ",
    opciones: [
      ...formulario.opciones,
      { ...opcionNueva("n1"), sabor: "Sabor nuevo ", precio: "50.000", stock: "3" },
    ],
  };
  // La respuesta de este no llegó: el formulario sigue con la versión de antes.
  const guardado = await guardar(entrada);
  guardados.mockClear();

  expect(await guardar(entrada)).toEqual(guardado);
  expect(guardados).not.toHaveBeenCalled();
});

test("dos guardados seguidos desde el mismo formulario", async () => {
  const primero = await guardar(enForm(await abrir(), { precio: "64.000" }));
  const segundo = await guardar(enForm(primero, { precio: "65.000" }));
  expect(segundo.version).not.toBe(primero.version);
  expect((await abrir()).opciones.map((o) => o.precio)).toContain(65000);
});

test("al crear no hay versión, y después sí", async () => {
  const creado = await guardar({
    ...aValores(null),
    marca: "Marca de prueba",
    nombre: "Producto de prueba",
    categoriaId: "1",
    opciones: [{ ...opcionNueva("n0"), precio: "50.000", stock: "3" }],
    version: null,
  });
  expect(await guardar(enForm(creado, { precio: "51.000" }))).toMatchObject({
    id: creado.id,
    opciones: [{ precio: 51000, stock: 3 }],
  });
});

test("editar sin versión no guarda", async () => {
  const entrada = { ...enForm(await abrir(), { precio: "66.000" }), version: null };
  expect(await guardarProductoAdmin(entrada)).toEqual(CAMBIADO);
  expect(guardados).not.toHaveBeenCalled();
});
