import { describe, expect, test } from "vitest";
import {
  agruparPorProducto,
  conStockPrimero,
  descuentoDe,
  disponibles,
  elegidaAlAbrir,
  esSinFondo,
  linkOpcion,
  nombreConSubmarca,
  opcionDelLink,
  opcionInicial,
  textoElegir,
  textoStock,
} from "./productos";
import type { Variante } from "./variante";

const v = (datos: Partial<Variante>): Variante => ({
  id: 1,
  productoId: 7,
  marca: "Marca",
  submarca: null,
  nombre: "Whey Protein",
  categoria: "Proteína",
  ordenCategoria: null,
  sabor: "Chocolate",
  tamano: "1 kg",
  precio: 1000,
  precioOferta: null,
  precioVigente: 1000,
  stock: 5,
  visible: true,
  imagen: null,
  fotosExtra: [],
  descripcion: "",
  gramos: null,
  gramosScoop: null,
  ...datos,
});

const etiquetas = (variantes: Variante[]) =>
  agruparPorProducto(variantes)[0].opciones.map((o) => o.etiqueta);

describe("agruparPorProducto", () => {
  test("las fotos de cada opción: la suya primero, después las extra, sin repetir", () => {
    const [{ opciones }] = agruparPorProducto([
      v({ id: 1, imagen: "a", fotosExtra: ["x", "a", "y"] }),
      v({ id: 2, sabor: "Vainilla", imagen: "b", fotosExtra: ["x", "a", "y"] }),
      v({ id: 3, sabor: "Frutilla", imagen: null, fotosExtra: ["x"] }),
      v({ id: 4, sabor: "Banana", imagen: null }),
    ]);
    expect(opciones.map((o) => o.fotos)).toEqual([["a", "x", "y"], ["b", "x", "a", "y"], ["x"], []]);
  });

  test("junta las variantes de cada producto y conserva el orden", () => {
    const productos = agruparPorProducto([
      v({ id: 1, productoId: 7 }),
      v({ id: 2, productoId: 8 }),
      v({ id: 3, productoId: 7, sabor: "Vainilla" }),
    ]);
    expect(productos.map((p) => [p.id, p.opciones.map((o) => o.id)])).toEqual([
      [7, [1, 3]],
      [8, [2]],
    ]);
  });

  test("con una sola variante, el sabor y el tamaño son datos comunes", () => {
    expect(agruparPorProducto([v({})])[0].comun).toBe("Chocolate · 1 kg");
  });

  test("lo que se repite en todas va aparte y no en cada opción", () => {
    const lista = [v({ id: 1, sabor: "Açaí" }), v({ id: 2, sabor: "Citrus" })];
    expect(agruparPorProducto(lista)[0].comun).toBe("1 kg");
    expect(etiquetas(lista)).toEqual(["Açaí", "Citrus"]);
  });

  test("si cambian los dos, la opción muestra sabor y tamaño", () => {
    const lista = [v({ id: 1 }), v({ id: 2, sabor: "Vainilla", tamano: "3 kg" })];
    expect(agruparPorProducto(lista)[0].comun).toBeNull();
    expect(etiquetas(lista)).toEqual(["Chocolate 1 kg", "Vainilla 3 kg"]);
  });

  test("ninguna opción queda sin nombre", () => {
    expect(etiquetas([v({ id: 1 }), v({ id: 2 })])).toEqual(["Opción 1", "Opción 2"]);
    expect(etiquetas([v({ id: 1, sabor: null }), v({ id: 2 })])).toEqual(["Opción 1", "Chocolate"]);
  });

  test("cada opción lleva su precio, su descuento y su foto", () => {
    const [{ opciones }] = agruparPorProducto([
      v({ id: 1, precioOferta: 900, precioVigente: 900, imagen: "a" }),
      v({ id: 2, sabor: "Vainilla" }),
    ]);
    expect(opciones[0]).toMatchObject({ precioOferta: 900, porcentajeOferta: 10, imagen: "a" });
    expect(opciones[1]).toMatchObject({ precioOferta: null, porcentajeOferta: null, imagen: null });
  });
});

test("los scoops se calculan por opción, con el precio de oferta", () => {
  const [{ opciones }] = agruparPorProducto([
    v({ id: 1, gramos: 1000, gramosScoop: 30, precioVigente: 45000 }),
    v({ id: 2, tamano: "3 kg", gramos: 3000, gramosScoop: 30, precioVigente: 130000 }),
    v({ id: 3, tamano: null, gramosScoop: 30 }),
  ]);
  expect(opciones.map((o) => o.scoops)).toEqual([
    { cantidad: 33, precio: 1364 },
    { cantidad: 100, precio: 1300 },
    null,
  ]);
});

describe("resumen", () => {
  const resumen = (...lista: Partial<Variante>[]) =>
    agruparPorProducto(lista.map((datos, i) => v({ id: i + 1, ...datos })))[0].resumen;

  test("una sola variante → sabor y tamaño", () => expect(resumen({})).toBe("Chocolate · 1 kg"));
  test("cambia el sabor", () => {
    expect(resumen({ sabor: "Açaí" }, { sabor: "Citrus" })).toBe("2 sabores · 1 kg");
  });
  test("cambia el tamaño", () => {
    expect(resumen({ sabor: null }, { sabor: null, tamano: "3 kg" })).toBe("1 kg o 3 kg");
    expect(resumen({}, { tamano: "2 kg" }, { tamano: "3 kg" })).toBe("Chocolate · 3 tamaños");
  });
  test("cambian los dos", () => {
    expect(resumen({}, { sabor: "Vainilla" }, { tamano: "3 kg" })).toBe(
      "2 sabores · 1 kg o 3 kg",
    );
  });
  test("si a una le falta el sabor, cuenta opciones", () => {
    expect(resumen({ sabor: null }, { tamano: "3 kg" })).toBe("2 opciones");
  });
  test("lo que no tiene stock no cuenta", () => {
    expect(resumen({}, { sabor: "Vainilla", stock: 0 })).toBe("Chocolate · 1 kg");
    expect(resumen({ stock: 0 }, { sabor: "Vainilla", stock: 0 })).toBe("2 sabores · 1 kg");
  });
  test("sin datos → null", () => expect(resumen({ sabor: null, tamano: null })).toBeNull());
});

test("varía el precio solo si las opciones no cuestan lo mismo", () => {
  const varia = (...precios: number[]) =>
    agruparPorProducto(
      precios.map((precio, i) => v({ id: i + 1, sabor: `S${i}`, precio, precioVigente: precio })),
    )[0].variaPrecio;
  expect(varia(100)).toBe(false);
  expect(varia(100, 100)).toBe(false);
  expect(varia(100, 200)).toBe(true);
});

test("el precio de lo que no tiene stock no cuenta", () => {
  const [p] = agruparPorProducto([
    v({ id: 1, precio: 100, precioVigente: 100 }),
    v({ id: 2, sabor: "Vainilla", precio: 200, precioVigente: 200, stock: 0 }),
  ]);
  expect(p.variaPrecio).toBe(false);
});

describe("eleccion", () => {
  const eleccion = (...lista: Partial<Variante>[]) =>
    agruparPorProducto(lista.map((datos, i) => v({ id: i + 1, ...datos })))[0].eleccion;

  test("cambia el sabor", () => expect(eleccion({}, { sabor: "Vainilla" })).toBe("sabor"));
  test("cambia el tamaño", () => expect(eleccion({}, { tamano: "3 kg" })).toBe("tamaño"));
  test("cambian los dos", () => {
    expect(eleccion({}, { sabor: "Vainilla", tamano: "3 kg" })).toBe("opción");
  });
  test("una sola con stock o ninguna → null", () => {
    expect(eleccion({}, { sabor: "Vainilla", stock: 0 })).toBeNull();
    expect(eleccion({ stock: 0 }, { sabor: "Vainilla", stock: 0 })).toBeNull();
  });
});

test("disponibles deja solo las opciones con stock", () => {
  const [p] = agruparPorProducto([v({ id: 1, stock: 0 }), v({ id: 2, sabor: "Vainilla" })]);
  expect(disponibles(p).map((o) => o.id)).toEqual([2]);
});

describe("descuentoDe", () => {
  /** Cada opción: porcentaje de oferta (0, sin oferta) y stock. */
  const descuento = (...lista: [porcentaje: number, stock?: number][]) =>
    descuentoDe(
      agruparPorProducto(
        lista.map(([porcentaje, stock = 5], i) => {
          const precioOferta = porcentaje ? 1000 - porcentaje * 10 : null;
          return v({
            id: i + 1,
            sabor: `S${i}`,
            precioOferta,
            precioVigente: precioOferta ?? 1000,
            stock,
          });
        }),
      )[0],
    );

  test("en una de dos → hasta", () => {
    expect(descuento([10], [0])).toEqual({ porcentaje: 10, hasta: true });
  });
  test("igual en las dos → sin hasta", () => {
    expect(descuento([10], [10])).toEqual({ porcentaje: 10, hasta: false });
  });
  test("distintos → el mayor, con hasta", () => {
    expect(descuento([10], [20])).toEqual({ porcentaje: 20, hasta: true });
  });
  test("la única oferta no tiene stock → null", () => {
    expect(descuento([10, 0], [0])).toBeNull();
  });
});

test.each([
  [0, "Fuera de stock"],
  [1, "Queda 1 unidad"],
  [6, "Quedan 6 unidades"],
])("stock %i → %s", (stock, esperado) => {
  expect(textoStock(stock)).toBe(esperado);
});

describe("opcionInicial", () => {
  const inicial = (datos: [precio: number, stock: number][]) =>
    opcionInicial(
      agruparPorProducto(
        datos.map(([precioVigente, stock], i) =>
          v({ id: i + 1, sabor: `S${i}`, precio: 1000, precioOferta: precioVigente, precioVigente, stock }),
        ),
      )[0],
    ).id;

  test("la más barata que se puede comprar", () => {
    expect(inicial([[700, 2], [250, 0], [300, 5], [400, 5]])).toBe(3);
  });
  test("mismo precio → la primera", () => expect(inicial([[300, 1], [300, 1]])).toBe(1));
  test("sin stock en ninguna → la más barata", () => expect(inicial([[700, 0], [300, 0]])).toBe(2));
});

describe("elegidaAlAbrir", () => {
  const alAbrir = (variantes: Variante[]) =>
    elegidaAlAbrir(agruparPorProducto(variantes)[0])?.id ?? null;

  test("dos sabores con stock → ninguna", () => {
    expect(alAbrir([v({ id: 1 }), v({ id: 2, sabor: "Vainilla" })])).toBeNull();
  });
  test("un solo sabor con stock → ese", () => {
    expect(alAbrir([v({ id: 1, stock: 0 }), v({ id: 2, sabor: "Vainilla" })])).toBe(2);
  });
  test("una sola variante → esa", () => expect(alAbrir([v({ id: 1 })])).toBe(1));
  test("todo agotado → la más barata", () => {
    const barata = v({ id: 2, sabor: "Vainilla", stock: 0, precio: 900, precioVigente: 900 });
    expect(alAbrir([v({ id: 1, stock: 0 }), barata])).toBe(2);
  });
});

test.each([
  ["sabor", "Elegí el sabor"],
  ["tamaño", "Elegí el tamaño"],
  ["opción", "Elegí una opción"],
  [null, "Elegí una opción"],
] as const)("textoElegir(%j) → %s", (eleccion, esperado) => {
  expect(textoElegir(eleccion)).toBe(esperado);
});

test.each([
  ["https://x.supabase.co/productos/whey-sin-fondo.webp", true],
  ["https://x.supabase.co/productos/Whey_Sin_Fondo.png", true],
  ["https://x.supabase.co/productos/whey%20sin%20fondo.png", true],
  ["https://x.supabase.co/productos/whey.png", false],
  [null, false],
])("%j → sin fondo: %j", (url, esperado) => {
  expect(esSinFondo(url)).toBe(esperado);
});

test("conStockPrimero manda al final lo agotado, sin cambiar el orden del resto", () => {
  const productos = agruparPorProducto([
    v({ id: 1, productoId: 7, stock: 0 }),
    v({ id: 2, productoId: 8 }),
    v({ id: 3, productoId: 9 }),
  ]);
  expect(conStockPrimero(productos).map((p) => p.id)).toEqual([8, 9, 7]);
});

test("nombreConSubmarca junta submarca y nombre", () => {
  expect(nombreConSubmarca({ submarca: "Platinum", nombre: "Whey Protein" })).toBe(
    "Platinum Whey Protein",
  );
  expect(nombreConSubmarca({ submarca: null, nombre: "Creatina" })).toBe("Creatina");
});

test("el link de una opción la deja elegida", () => {
  const link = linkOpcion({ id: 31, productoId: 7 });
  expect(link).toBe("/productos/7?opcion=31");
  expect(opcionDelLink(new URL(link, "https://x.com").search)).toBe(31);
});

test.each(["", "?otra=1", "?opcion=", "?opcion=abc"])("sin opción en el link (%j), ninguna", (q) => {
  expect(opcionDelLink(q)).toBeNull();
});
