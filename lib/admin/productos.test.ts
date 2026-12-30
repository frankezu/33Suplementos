import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// Una respuesta por consulta, en orden.
const respuestas = vi.hoisted(() => [] as { data: unknown; error: unknown }[]);
const { from, rpc, select, update, eq } = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  select: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
}));

// Cliente falso: cada método devuelve la misma consulta, que se resuelve con la próxima respuesta.
vi.mock("@/lib/supabase", () => {
  const consulta: Record<string, unknown> = {
    maybeSingle: () => consulta,
    then: (resolver: (r: unknown) => unknown) =>
      Promise.resolve(respuestas.shift() ?? { data: [], error: null }).then(resolver),
  };
  for (const [nombre, espia] of Object.entries({ select, update, eq })) {
    consulta[nombre] = (...valores: unknown[]) => (espia(...valores), consulta);
  }
  return {
    getSupabase: () => ({
      from: (tabla: string) => (from(tabla), consulta),
      rpc: (...valores: unknown[]) => (rpc(...valores), consulta),
    }),
  };
});

import { ErrorParaMostrar } from "./accion";
import {
  fotoDeProducto,
  cambiarStock,
  guardarProducto,
  leerProducto,
  listarProductos,
  opcionesDelFormulario,
} from "./productos";

const opcion = (id: number, cambios: object = {}) => ({
  id,
  sabor: "Chocolate",
  tamano: "1 kg",
  gramos: 1000,
  precio: 45000,
  precio_oferta: null,
  stock: 6,
  imagen: null,
  activo: true,
  ...cambios,
});

const producto = (id: number, cambios: object = {}) => ({
  id,
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoria_id: 1,
  descripcion: "",
  imagen: null,
  gramos_scoop: null,
  activo: true,
  marcas: { nombre: "Star Nutrition" },
  categorias: { nombre: "Proteína", orden: 1 },
  variantes: [opcion(id * 10)],
  ...cambios,
});

const responder = (data: unknown, error: unknown = null) => respuestas.push({ data, error });

beforeEach(() => {
  respuestas.length = 0;
});

afterEach(() => vi.clearAllMocks());

describe("listarProductos", () => {
  test("arma el producto con sus opciones", async () => {
    responder([producto(1, { imagen: "https://example.com/foto.png" })]);
    expect(await listarProductos()).toEqual([
      {
        id: 1,
        marca: "Star Nutrition",
        submarca: "Platinum",
        nombre: "Whey Protein",
        categoriaId: 1,
        categoria: "Proteína",
        descripcion: "",
        // Tal como está en la base, aunque la tienda no la muestre.
        imagen: "https://example.com/foto.png",
        fotos: [],
        gramosScoop: null,
        activo: true,
        opciones: [
          {
            id: 10,
            sabor: "Chocolate",
            tamano: "1 kg",
            gramos: 1000,
            precio: 45000,
            precioOferta: null,
            stock: 6,
            imagen: null,
            activo: true,
          },
        ],
      },
    ]);
    expect(from).toHaveBeenCalledWith("productos");
    expect(eq).not.toHaveBeenCalled();
  });

  test.each([
    ["sin la columna", undefined, []],
    ["null", null, []],
    ["un texto", "foto", []],
    ["en su orden, sin lo que no es texto", ["b", null, "https://example.com/a.png"], ["b", "https://example.com/a.png"]],
  ])("fotos extra: %s", async (_, fotos, esperadas) => {
    responder([producto(1, { fotos })]);
    expect((await listarProductos())[0].fotos).toEqual(esperadas);
  });

  test("incluye los ocultos y ordena por categoría, marca, línea y nombre", async () => {
    const creatina = { nombre: "Creatina", orden: 2 };
    responder([
      producto(1, { categorias: { nombre: "Vitaminas", orden: null } }),
      producto(2, { categorias: creatina, activo: false }),
      producto(3, { marcas: { nombre: "Zeta" } }),
      producto(4, { submarca: "Premium" }),
      producto(5, { nombre: "Whey Isolate" }),
      producto(6),
      producto(7, { submarca: "" }),
    ]);
    const lista = await listarProductos();
    expect(lista.map((p) => p.id)).toEqual([7, 5, 6, 4, 3, 2, 1]);
    expect(lista[0].submarca).toBeNull();
    expect(lista[5].activo).toBe(false);
  });

  test("ordena las opciones como la tienda: sabor, precio actual, tamaño", async () => {
    responder([
      producto(1, {
        variantes: [
          opcion(1, { sabor: "Vainilla", precio: 1000 }),
          opcion(2, { tamano: "2 kg", precio: 90000, precio_oferta: 40000 }),
          opcion(3, { tamano: "900 g", precio: 45000 }),
          // Una oferta que no baja el precio no cuenta.
          opcion(4, { tamano: "5 kg", precio: 50000, precio_oferta: 60000 }),
          opcion(5, { tamano: "10 kg", precio: 50000 }),
        ],
      }),
    ]);
    const [{ opciones }] = await listarProductos();
    expect(opciones.map((o) => o.id)).toEqual([2, 3, 4, 5, 1]);
  });

  test("una fila con datos raros no tira abajo la lista", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    responder([
      producto(1, {
        gramos_scoop: "mucho",
        categorias: { nombre: "Proteína" },
        variantes: [opcion(1, { sabor: " ", gramos: -1 }), opcion(2, { precio: null })],
      }),
      producto(2, { marcas: null }),
    ]);
    const lista = await listarProductos();
    expect(lista.map((p) => p.id)).toEqual([1]);
    expect(lista[0].gramosScoop).toBeNull();
    expect(lista[0].opciones).toMatchObject([{ id: 1, sabor: null, gramos: null }]);
    expect(lista[0].opciones).toHaveLength(1);
  });

  test("si falla la base, el error lleva solo el código", async () => {
    responder(null, { code: "57014", message: "detalle" });
    await expect(listarProductos()).rejects.toThrow("No se pudo leer los productos (57014)");
  });
});

describe("leerProducto", () => {
  test("trae uno solo, con su versión", async () => {
    responder(producto(3));
    expect(await leerProducto(3)).toMatchObject({
      id: 3,
      marca: "Star Nutrition",
      version: expect.stringMatching(/^[0-9a-f]{16}$/),
    });
    expect(eq).toHaveBeenCalledExactlyOnceWith("id", 3);
  });

  test("si no existe, null", async () => {
    responder(null);
    expect(await leerProducto(999)).toBeNull();
  });
});

describe("guardarProducto", () => {
  const validado = {
    id: null,
    marca: "Star Nutrition",
    submarca: null,
    nombre: "Whey Protein",
    categoriaId: 1,
    descripcion: "",
    imagen: null,
    fotos: ["b", "a"],
    gramosScoop: 32.5,
    activo: true,
    opciones: [
      {
        id: null,
        sabor: "Chocolate",
        tamano: "1 kg",
        gramos: 1000,
        precio: 45000,
        precioOferta: 40000,
        stock: 6,
        imagen: null,
        activo: false,
      },
    ],
  };

  test("manda el producto y las opciones a guardar_producto, y devuelve el id", async () => {
    responder(7);
    expect(await guardarProducto(validado)).toBe(7);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("guardar_producto", {
      p_producto: {
        id: null,
        marca: "Star Nutrition",
        submarca: null,
        nombre: "Whey Protein",
        categoria_id: 1,
        descripcion: "",
        imagen: null,
        fotos: ["b", "a"],
        gramos_scoop: 32.5,
        activo: true,
      },
      p_variantes: [
        {
          id: null,
          sabor: "Chocolate",
          tamano: "1 kg",
          gramos: 1000,
          precio: 45000,
          precio_oferta: 40000,
          stock: 6,
          imagen: null,
          activo: false,
        },
      ],
    });
  });

  test.each([
    ["23505", "Ya hay una opción guardada con ese sabor y tamaño. Recargá la página para verla."],
    ["PR001", "Ya hay un producto con esa marca, línea y nombre. Buscalo en la lista."],
  ])("el código %s se explica", async (code, mensaje) => {
    responder(null, { code });
    await expect(guardarProducto(validado)).rejects.toThrow(new ErrorParaMostrar(mensaje));
  });

  test("otro error lleva solo el código", async () => {
    responder(null, { code: "57014", message: "detalle" });
    const error = await guardarProducto(validado).catch((e) => e);
    expect(error).not.toBeInstanceOf(ErrorParaMostrar);
    expect(error.message).toBe("No se pudo guardar el producto (57014)");
  });
});

describe("opcionesDelFormulario", () => {
  test("marcas por nombre y categorías en el orden de la tienda", async () => {
    responder([{ nombre: "Zeta" }, { nombre: "Alfa" }]);
    responder([
      { id: 1, nombre: "Vitaminas", orden: null },
      { id: 2, nombre: "Creatina", orden: 2 },
      { id: 3, nombre: "Proteína", orden: 1 },
    ]);
    expect(await opcionesDelFormulario()).toEqual({
      marcas: ["Alfa", "Zeta"],
      categorias: [
        { id: 3, nombre: "Proteína" },
        { id: 2, nombre: "Creatina" },
        { id: 1, nombre: "Vitaminas" },
      ],
    });
  });

  test("si falla la base, falla", async () => {
    responder(null, { code: "57014" });
    responder([]);
    await expect(opcionesDelFormulario()).rejects.toThrow("(57014)");
  });
});

describe("cambiarStock", () => {
  test("solo cambia si el stock sigue como lo vio quien toca", async () => {
    responder([{ id: 1 }]);
    expect(await cambiarStock({ id: 1, desde: 6, hasta: 5 })).toEqual({
      cambiado: true,
      stock: 5,
    });
    expect(from).toHaveBeenCalledExactlyOnceWith("variantes");
    expect(update).toHaveBeenCalledExactlyOnceWith({ stock: 5 });
    expect(eq.mock.calls).toEqual([
      ["id", 1],
      ["stock", 6],
    ]);
  });

  test("si no cambió ninguna fila, devuelve el stock que hay", async () => {
    responder([]);
    responder({ stock: 4 });
    expect(await cambiarStock({ id: 1, desde: 6, hasta: 5 })).toEqual({
      cambiado: false,
      stock: 4,
    });
    expect(select).toHaveBeenLastCalledWith("stock");
    expect(update).toHaveBeenCalledOnce();
  });

  test.each([
    ["al guardar", [{ data: null, error: { code: "57014" } }]],
    [
      "al releer",
      [
        { data: [], error: null },
        { data: null, error: { code: "57014" } },
      ],
    ],
  ])("si falla la base %s, falla", async (_, lista) => {
    respuestas.push(...lista);
    await expect(cambiarStock({ id: 1, desde: 6, hasta: 5 })).rejects.toThrow("(57014)");
  });

  test("si la opción no existe, falla", async () => {
    responder([]);
    responder(null);
    await expect(cambiarStock({ id: 999, desde: 6, hasta: 5 })).rejects.toThrow();
  });
});

describe("fotoDeProducto", () => {
  const FOTOS = "https://proyecto.supabase.co/storage/v1/object/public/productos";
  const elegir = (imagen: string | null, ...deOpciones: (string | null)[]) =>
    fotoDeProducto({ imagen, opciones: deOpciones.map((foto) => ({ imagen: foto })) });

  test("manda la del producto", () => {
    expect(elegir(`${FOTOS}/a.webp`, `${FOTOS}/b.webp`)).toBe(`${FOTOS}/a.webp`);
  });

  test("sin la del producto, la primera de sus opciones", () => {
    expect(elegir(null, null, `${FOTOS}/b.webp`)).toBe(`${FOTOS}/b.webp`);
  });

  test("una de otro sitio no se usa", () => {
    expect(elegir("https://example.com/a.png", `${FOTOS}/b.webp`)).toBe(`${FOTOS}/b.webp`);
    expect(elegir("https://example.com/a.png")).toBeNull();
  });

  test("sin ninguna, nada", () => {
    expect(elegir(null, null)).toBeNull();
  });
});
