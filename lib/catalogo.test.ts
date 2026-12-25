import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const respuesta = vi.hoisted(() => ({ data: null as unknown, error: null as unknown }));
const llamadas = vi.hoisted(() => ({ from: vi.fn(), select: vi.fn(), in: vi.fn() }));

// Cliente falso: cada método devuelve la misma consulta, que se resuelve con `respuesta`.
vi.mock("@/lib/supabase", () => {
  const consulta = {
    select: (columnas: string) => (llamadas.select(columnas), consulta),
    in: (columna: string, valores: number[]) => (llamadas.in(columna, valores), consulta),
    eq: () => consulta,
    maybeSingle: () => consulta,
    then: (resolver: (r: typeof respuesta) => unknown) => Promise.resolve(respuesta).then(resolver),
  };
  return { getSupabase: () => ({ from: (tabla: string) => (llamadas.from(tabla), consulta) }) };
});

import { getCatalogo, getConfig, getVariantesPorId } from "./catalogo";

function fila(id: number, variante: object = {}, producto: object = {}) {
  return {
    id,
    producto_id: 1,
    sabor: null,
    tamano: "300 g",
    precio: 20000,
    precio_oferta: null,
    stock: 5,
    imagen: null,
    activo: true,
    productos: {
      submarca: null,
      nombre: "Creatina",
      descripcion: "",
      imagen: null,
      activo: true,
      marcas: { nombre: "ENA Sport" },
      categorias: { nombre: "Creatina" },
      ...producto,
    },
    ...variante,
  };
}

let aviso: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  respuesta.data = [];
  respuesta.error = null;
  aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("getCatalogo", () => {
  test("lee variantes con su producto, marca y categoría", async () => {
    respuesta.data = [fila(1)];
    expect(await getCatalogo()).toMatchObject([{ id: 1, marca: "ENA Sport", precioVigente: 20000 }]);
    expect(llamadas.from).toHaveBeenCalledWith("variantes");
    expect(llamadas.select).toHaveBeenCalledWith("*, productos(*, marcas(nombre), categorias(*))");
  });

  test("getCatalogo saltea filas inválidas", async () => {
    respuesta.data = [fila(1), fila(2, { precio: null }), fila(3)];
    expect((await getCatalogo()).map((v) => v.id)).toEqual([1, 3]);
    expect(aviso).toHaveBeenCalledExactlyOnceWith("[catalogo] fila inválida", 2);
  });

  test("no incluye variantes ni productos inactivos", async () => {
    respuesta.data = [fila(1, { activo: false }), fila(2, {}, { activo: false }), fila(3)];
    expect((await getCatalogo()).map((v) => v.id)).toEqual([3]);
  });

  test("ordena por categoría, marca, nombre, sabor y tamaño", async () => {
    const whey = { nombre: "Whey", categorias: { nombre: "Proteína" } };
    respuesta.data = [
      fila(1, { sabor: "Vainilla", tamano: "1 kg" }, whey),
      fila(2, { sabor: "Chocolate", tamano: "3 kg" }, whey),
      fila(3, { sabor: "Chocolate", tamano: "1 kg" }, whey),
      fila(4, {}, { marcas: { nombre: "Star Nutrition" } }),
      fila(5),
    ];
    expect((await getCatalogo()).map((v) => v.id)).toEqual([5, 4, 3, 2, 1]);
  });

  test("no mezcla las submarcas de una misma marca", async () => {
    respuesta.data = [
      fila(1, { tamano: "3 kg" }, { submarca: "Platinum" }),
      fila(2, { tamano: "1 kg" }, { submarca: "Premium" }),
      fila(3, { tamano: "1 kg" }, { submarca: "Platinum" }),
    ];
    expect((await getCatalogo()).map((v) => v.id)).toEqual([3, 1, 2]);
  });

  test("las categorías van por su orden y, sin orden, al final", async () => {
    const categoria = (nombre: string, orden?: number) => ({ categorias: { nombre, orden } });
    respuesta.data = [
      fila(1, {}, categoria("Creatina", 2)),
      fila(2, {}, categoria("Vitaminas")),
      fila(3, {}, categoria("Proteína", 1)),
      fila(4, {}, categoria("Aminoácidos")),
    ];
    expect((await getCatalogo()).map((v) => v.id)).toEqual([3, 1, 4, 2]);
  });

  test("dentro de cada sabor, primero lo más barato", async () => {
    respuesta.data = [
      fila(1, { tamano: "1 kg", precio: 70000 }),
      fila(2, { tamano: "Doypack 300 g", precio: 25000 }),
    ];
    expect((await getCatalogo()).map((v) => v.id)).toEqual([2, 1]);
  });

  test("getCatalogo lanza si supabase devuelve error", async () => {
    respuesta.data = null;
    respuesta.error = { message: "caído" };
    await expect(getCatalogo()).rejects.toThrow("caído");
  });
});

describe("getVariantesPorId", () => {
  test("pide solo esos ids e incluye las no visibles", async () => {
    respuesta.data = [fila(7, { activo: false })];
    expect(await getVariantesPorId([7, 8])).toMatchObject([{ id: 7, visible: false }]);
    expect(llamadas.in).toHaveBeenCalledWith("id", [7, 8]);
  });

  test("lanza si supabase devuelve error", async () => {
    respuesta.error = { message: "caído" };
    await expect(getVariantesPorId([1])).rejects.toThrow("caído");
  });
});

describe("getConfig", () => {
  test("sin fila → descuento 0", async () => {
    respuesta.data = null;
    expect(await getConfig()).toMatchObject({ descuentoTransferencia: 0, alias: "" });
  });

  test("lanza si supabase devuelve error", async () => {
    respuesta.error = { message: "caído" };
    await expect(getConfig()).rejects.toThrow("caído");
  });
});
