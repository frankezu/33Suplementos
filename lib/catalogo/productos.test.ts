import { describe, expect, test } from "vitest";
import { agruparPorProducto, destacados, esSinFondo, opcionInicial, textoStock } from "./productos";
import type { Variante } from "./variante";

const v = (datos: Partial<Variante>): Variante => ({
  id: 1,
  productoId: 7,
  marca: "Marca",
  submarca: null,
  nombre: "Whey Protein",
  categoria: "Proteína",
  sabor: "Chocolate",
  tamano: "1 kg",
  precio: 1000,
  precioOferta: null,
  precioVigente: 1000,
  stock: 5,
  visible: true,
  imagen: null,
  descripcion: "",
  ...datos,
});

const etiquetas = (variantes: Variante[]) =>
  agruparPorProducto(variantes)[0].opciones.map((o) => o.etiqueta);

describe("agruparPorProducto", () => {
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

describe("resumen", () => {
  const resumen = (...lista: Partial<Variante>[]) =>
    agruparPorProducto(lista.map((datos, i) => v({ id: i + 1, ...datos })))[0].resumen;

  test("una sola variante → sabor y tamaño", () => expect(resumen({})).toBe("Chocolate · 1 kg"));
  test("cambia el sabor", () => {
    expect(resumen({ sabor: "Açaí" }, { sabor: "Citrus" })).toBe("2 sabores · 1 kg");
  });
  test("cambia el tamaño", () => {
    expect(resumen({ sabor: null }, { sabor: null, tamano: "3 kg" })).toBe("2 tamaños");
    expect(resumen({}, { tamano: "3 kg" })).toBe("Chocolate · 2 tamaños");
  });
  test("cambian los dos", () => {
    expect(resumen({}, { sabor: "Vainilla", tamano: "3 kg" })).toBe("2 opciones");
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

test.each([
  [0, "Sin stock"],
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
  test("sin stock en ninguna → la primera", () => expect(inicial([[700, 0], [300, 0]])).toBe(1));
});

describe("destacados", () => {
  const ids = (lista: Variante[]) => destacados(lista, 2).map((x) => x.id);

  test("solo con foto sin fondo y stock, una por producto", () => {
    expect(
      ids([
        v({ id: 1, productoId: 1 }),
        v({ id: 2, productoId: 2, imagen: "a-sin-fondo.webp", stock: 0 }),
        v({ id: 3, productoId: 2, imagen: "a-sin-fondo.webp" }),
        v({ id: 4, productoId: 2, imagen: "a-sin-fondo.webp" }),
        v({ id: 5, productoId: 3, imagen: "b.jpg" }),
        v({ id: 6, productoId: 4, imagen: "c-sin-fondo.webp" }),
        v({ id: 7, productoId: 5, imagen: "d-sin-fondo.webp" }),
      ]),
    ).toEqual([3, 6]);
  });

  test("sin fotos no hay destacados", () => expect(ids([v({})])).toEqual([]));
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
