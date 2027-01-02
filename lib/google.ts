import { linkOpcion } from "@/lib/catalogo/productos";
import { titulo, type Variante } from "@/lib/catalogo/variante";

/**
 * Los productos como los lee Google Shopping: en un archivo (`/google.xml`) y dentro de la página de
 * cada uno. Van con el id de la opción en los dos lados: así Google sabe que son lo mismo.
 */

const MAX_TITULO = 150;
const MAX_DESCRIPCION = 5000;
const MAX_FOTOS_EXTRA = 10;

const importe = (pesos: number) => pesos.toFixed(2);

function comunes(v: Variante, base: URL) {
  const nombre = titulo(v);
  return {
    id: String(v.id),
    nombre: nombre.slice(0, MAX_TITULO),
    descripcion: (v.descripcion.trim() || `${nombre}. ${v.categoria}.`).slice(0, MAX_DESCRIPCION),
    link: new URL(linkOpcion(v), base).href,
    fotos: [...new Set([v.imagen, ...v.fotosExtra])].filter((foto) => foto !== null),
  };
}

const SIMBOLOS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

/** Un carácter de control pegado en una descripción haría ilegible el archivo entero. */
const escapar = (texto: string) =>
  texto.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, (s) => SIMBOLOS[s]);

const etiqueta = (nombre: string, valor: string) => `<${nombre}>${escapar(valor)}</${nombre}>`;

function item(v: Variante, base: URL): string {
  const { id, nombre, descripcion, link, fotos } = comunes(v, base);
  const [foto, ...extra] = fotos;
  // Google no acepta productos sin foto ni con una de relleno.
  if (!foto) return "";
  const datos: [string, string][] = [
    ["id", id],
    ["title", nombre],
    ["description", descripcion],
    ["link", link],
    ["image_link", foto],
    ...extra.slice(0, MAX_FOTOS_EXTRA).map((url): [string, string] => ["additional_image_link", url]),
    ["availability", v.stock > 0 ? "in_stock" : "out_of_stock"],
    ["price", `${importe(v.precio)} ARS`],
    ...(v.precioOferta === null
      ? []
      : [["sale_price", `${importe(v.precioOferta)} ARS`] as [string, string]]),
    ["condition", "new"],
    ["brand", v.marca],
    ["product_type", v.categoria],
  ];
  return `<item>${datos.map(([n, valor]) => etiqueta(`g:${n}`, valor)).join("")}</item>\n`;
}

/** El archivo que Google lee todos los días. */
export function archivoDeProductos(variantes: Variante[], base: URL): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>33 Suplementos</title>
${etiqueta("link", base.href)}
<description>Productos de 33 Suplementos</description>
${variantes.map((v) => item(v, base)).join("")}</channel>
</rss>
`;
}

/** Precio y stock de cada opción, para la página del producto. */
export function datosDeProducto(variantes: Variante[], base: URL) {
  return {
    "@context": "https://schema.org",
    "@graph": variantes.map((v) => {
      const { id, nombre, descripcion, link, fotos } = comunes(v, base);
      return {
        "@type": "Product",
        sku: id,
        name: nombre,
        description: descripcion,
        image: fotos,
        brand: { "@type": "Brand", name: v.marca },
        offers: {
          "@type": "Offer",
          url: link,
          price: importe(v.precioVigente),
          priceCurrency: "ARS",
          availability: `https://schema.org/${v.stock > 0 ? "InStock" : "OutOfStock"}`,
          itemCondition: "https://schema.org/NewCondition",
        },
      };
    }),
  };
}

/** Los datos como texto para un `<script>`, sin nada que pueda cerrarlo. */
export function enScript(datos: unknown): string {
  return JSON.stringify(datos).replace(/</g, "\\u003c");
}
