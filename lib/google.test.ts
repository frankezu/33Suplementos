import { describe, expect, test } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";
import { archivoDeProductos, datosDeProducto, enScript } from "./google";

const BASE = new URL("https://tienda.example.com");

const v = (datos: Partial<Variante> = {}): Variante => ({
  id: 31,
  productoId: 7,
  marca: "Marca",
  submarca: "Línea",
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
  imagen: "https://x.supabase.co/a.webp",
  fotosExtra: [],
  descripcion: "Proteína de suero.",
  gramos: null,
  gramosScoop: null,
  ...datos,
});

const archivo = (...variantes: Variante[]) => archivoDeProductos(variantes, BASE);

/** Lo que hay en cada etiqueta con ese nombre. */
const valores = (xml: string, etiqueta: string) =>
  [...xml.matchAll(new RegExp(`<${etiqueta}>([^]*?)</${etiqueta}>`, "g"))].map((m) => m[1]);

describe("archivoDeProductos", () => {
  test("cada opción lleva lo que Google exige", () => {
    const [item] = valores(archivo(v()), "item");
    expect(Object.fromEntries([...item.matchAll(/<(g:\w+)>([^<]*)</g)].map((m) => [m[1], m[2]]))).toEqual({
      "g:id": "31",
      "g:title": "Marca Línea Whey Protein Chocolate 1 kg",
      "g:description": "Proteína de suero.",
      "g:link": "https://tienda.example.com/productos/7?opcion=31",
      "g:image_link": "https://x.supabase.co/a.webp",
      "g:availability": "in_stock",
      "g:price": "1000.00 ARS",
      "g:condition": "new",
      "g:brand": "Marca",
      "g:product_type": "Proteína",
    });
  });

  test("cada sabor va por separado", () => {
    expect(valores(archivo(v({ id: 1 }), v({ id: 2 })), "g:id")).toEqual(["1", "2"]);
  });

  test("con oferta van los dos precios", () => {
    const xml = archivo(v({ precioOferta: 800, precioVigente: 800 }));
    expect(valores(xml, "g:price")).toEqual(["1000.00 ARS"]);
    expect(valores(xml, "g:sale_price")).toEqual(["800.00 ARS"]);
  });

  test("lo agotado va como agotado", () => {
    expect(valores(archivo(v({ stock: 0 })), "g:availability")).toEqual(["out_of_stock"]);
  });

  test("lo que no tiene foto queda afuera", () => {
    expect(valores(archivo(v({ id: 1, imagen: null }), v({ id: 2 })), "g:id")).toEqual(["2"]);
  });

  test("las fotos extra van aparte, sin repetir y hasta 10", () => {
    const extra = Array.from({ length: 12 }, (_, i) => `https://x.supabase.co/${i}.webp`);
    const fotos = ["https://x.supabase.co/a.webp", ...extra];
    const xml = archivo(v({ fotosExtra: fotos }));
    expect(valores(xml, "g:additional_image_link")).toEqual(extra.slice(0, 10));
  });

  test("sin foto propia va la primera extra", () => {
    const xml = archivo(v({ imagen: null, fotosExtra: ["https://x.supabase.co/b.webp"] }));
    expect(valores(xml, "g:image_link")).toEqual(["https://x.supabase.co/b.webp"]);
    expect(valores(xml, "g:additional_image_link")).toEqual([]);
  });

  test("sin descripción va el nombre con la categoría", () => {
    expect(valores(archivo(v({ descripcion: " " })), "g:description")).toEqual([
      "Marca Línea Whey Protein Chocolate 1 kg. Proteína.",
    ]);
  });

  test("escapa los símbolos y saca los caracteres que rompen el archivo", () => {
    const xml = archivo(v({ marca: "A & B", descripcion: 'Rinde <30> "scoops"\u0008' }));
    expect(valores(xml, "g:brand")).toEqual(["A &amp; B"]);
    expect(valores(xml, "g:description")).toEqual(["Rinde &lt;30&gt; &quot;scoops&quot;"]);
  });

  test("recorta el título a 150 y la descripción a 5000", () => {
    const xml = archivo(v({ nombre: "n".repeat(200), descripcion: "d".repeat(6000) }));
    expect(valores(xml, "g:title")[0]).toHaveLength(150);
    expect(valores(xml, "g:description")[0]).toHaveLength(5000);
  });

  test("sin productos sigue siendo un archivo válido", () => {
    const xml = archivo();
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss /);
    expect(xml).toContain('xmlns:g="http://base.google.com/ns/1.0"');
    expect(valores(xml, "item")).toEqual([]);
  });
});

describe("datosDeProducto", () => {
  test("cada opción con el mismo id, precio y link que en el archivo", () => {
    const datos = datosDeProducto([v({ precioOferta: 800, precioVigente: 800 })], BASE);
    expect(datos).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Product",
          sku: "31",
          name: "Marca Línea Whey Protein Chocolate 1 kg",
          description: "Proteína de suero.",
          image: ["https://x.supabase.co/a.webp"],
          brand: { "@type": "Brand", name: "Marca" },
          offers: {
            "@type": "Offer",
            url: "https://tienda.example.com/productos/7?opcion=31",
            price: "800.00",
            priceCurrency: "ARS",
            availability: "https://schema.org/InStock",
            itemCondition: "https://schema.org/NewCondition",
          },
        },
      ],
    });
  });

  test("lo agotado va como agotado", () => {
    const [producto] = datosDeProducto([v({ stock: 0 })], BASE)["@graph"];
    expect(producto.offers.availability).toBe("https://schema.org/OutOfStock");
  });
});

test("enScript no deja cerrar el script desde un texto de la base", () => {
  const texto = enScript({ nombre: "</script><b>" });
  expect(texto).not.toContain("<");
  expect(JSON.parse(texto)).toEqual({ nombre: "</script><b>" });
});
