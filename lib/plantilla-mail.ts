import "server-only";
import { formatearPesos } from "@/lib/formato";
import { linkWhatsApp } from "@/lib/whatsapp";

/**
 * Las piezas de los mails. Van con tablas y estilos en línea: los correos no leen hojas de estilo,
 * no cargan letras propias ni muestran SVG.
 */

export type LineaMail = {
  titulo: string;
  cantidad: number;
  subtotal: number;
  imagen: string | null;
};

export type Compra = {
  lineas: LineaMail[];
  subtotal: number;
  descuento: number;
  total: number;
};

// La paleta de `app/globals.css`, que un mail no puede leer: si cambia, hay que rehacerlos. `suave`
// es solo de los mails.
export const COLORES = {
  uva: "#1a1333",
  tinta: "#0f0b1e",
  suave: "#4a4266",
  acento: "#5b49db",
  borde: "#cfc9f5",
  lila: "#efedfc",
  hielo: "#f8f7fe",
  blanco: "#ffffff",
  whatsapp: "#25d366",
};

const LETRA = "font-family:Helvetica,Arial,sans-serif";
const TINTA = `${LETRA};color:${COLORES.tinta}`;
const SUAVE = `${LETRA};color:${COLORES.suave}`;
const TABLA = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';

const ENTIDADES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapar(texto: string): string {
  return texto.replace(/[&<>"']/g, (caracter) => ENTIDADES[caracter]);
}

const sinBarraFinal = (direccion = "") => direccion.replace(/\/+$/, "");

/** Dirección pública del sitio, para las imágenes. Null si no hay una que se pueda abrir desde un mail. */
export function sitio(): string | null {
  const direccion = sinBarraFinal(process.env.SITE_URL);
  return direccion.startsWith("https://") ? direccion : null;
}

/** Tabla de todo el ancho con el contenido (HTML) ya armado. */
function tabla(filas: string, estilo = ""): string {
  return `<table ${TABLA} width="100%" style="border-collapse:separate;${estilo}">${filas}</table>`;
}

/** Celda con fondo. El color va dos veces porque Outlook solo lee `bgcolor`. */
function celda(fondo: string, estilo: string, html: string, atributos = ""): string {
  return `<td bgcolor="${fondo}" ${atributos} style="background:${fondo};${estilo}">${html}</td>`;
}

function logo(): string {
  const base = sitio();
  const letra = `${LETRA};color:${COLORES.hielo};font-size:20px;font-weight:700`;
  return base
    ? `<img src="${escapar(base)}/mail/logo.png" width="242" height="44" alt="33 Suplementos" style="display:block;border:0;${letra}">`
    : `<div style="${letra}">33 Suplementos</div>`;
}

/** Outlook de Windows ignora `max-width`: esta tabla, que solo lee él, le pone el ancho. */
const ANCHO_OUTLOOK = [
  `<!--[if mso]><table ${TABLA} width="600" align="center"><tr><td><![endif]-->`,
  "<!--[if mso]></td></tr></table><![endif]-->",
];

/** El mail completo. `previa` es texto, lo que se lee en la lista de correos; `cuerpo` y `pie`, HTML. */
export function plantilla(p: { previa: string; cuerpo: string; pie: string }): string {
  const contenido = tabla(
    `<tr>${celda(COLORES.uva, "padding:18px 24px", logo())}</tr>` +
      `<tr>${celda(COLORES.blanco, "padding:28px 24px 30px", p.cuerpo)}</tr>` +
      `<tr><td style="padding:18px 24px 0;${SUAVE};font-size:13px;line-height:1.5">${p.pie}</td></tr>`,
    "max-width:600px",
  );
  const previa = `<div style="display:none;max-height:0;overflow:hidden">${escapar(p.previa)}</div>`;
  return [
    "<!doctype html>",
    '<html lang="es">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="color-scheme" content="light">',
    // Sin esto, el iPhone convierte el código y el CVU en links de teléfono.
    '<meta name="format-detection" content="telephone=no,date=no,address=no">',
    "</head>",
    '<body style="margin:0">',
    tabla(`<tr>${celda(COLORES.lila, "padding:0 0 28px", previa + ANCHO_OUTLOOK.join(contenido), 'align="center"')}</tr>`),
    "</body>",
    "</html>",
  ].join("\n");
}

export function encabezado(texto: string): string {
  return `<h1 style="margin:0 0 12px;${TINTA};font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-.4px">${escapar(texto)}</h1>`;
}

export function seccion(texto: string): string {
  return `<h2 style="margin:32px 0 10px;${TINTA};font-size:18px;line-height:1.3;font-weight:700">${escapar(texto)}</h2>`;
}

const PARRAFO = {
  normal: `margin:0 0 12px;${TINTA};font-size:16px`,
  suave: `margin:0 0 12px;${SUAVE};font-size:16px`,
  chico: `margin:0 0 12px;${SUAVE};font-size:14px;text-align:center`,
};

/** Recibe HTML: los datos de afuera se escapan antes. */
export function parrafo(html: string, tono: keyof typeof PARRAFO = "normal"): string {
  return `<p style="${PARRAFO[tono]};line-height:1.5">${html}</p>`;
}

/** Etiqueta y valor en dos columnas, sin los datos vacíos. Con `caja`, sobre un fondo lila. */
export function datos(
  filas: [etiqueta: string, valor: string][],
  { caja }: { caja: boolean } = { caja: false },
): string {
  const html = filas
    .filter(([, valor]) => valor)
    .map(
      ([etiqueta, valor]) =>
        `<tr><td valign="top" width="1%" style="padding:4px 16px 4px 0;${SUAVE};font-size:15px;line-height:1.4;white-space:nowrap">${escapar(etiqueta)}</td>` +
        `<td style="padding:4px 0;${TINTA};font-size:16px;line-height:1.4;font-weight:700;word-break:break-word">${escapar(valor)}</td></tr>`,
    )
    .join("");
  if (!html) return "";
  if (!caja) return tabla(html, "margin:0 0 10px");
  return tabla(`<tr>${celda(COLORES.lila, "padding:18px 20px", tabla(html))}</tr>`, "margin:4px 0 16px");
}

/**
 * Asunto y vista previa de un código, para leerlo sin abrir el mail. Dicen "código de verificación" al
 * lado del número y no llevan ningún otro (ni el 33): así lo reconocen más fácil el celular y Gmail.
 */
export function avisoDeCodigo(codigo: string): { asunto: string; previa: string } {
  return {
    asunto: `${codigo} es tu código de verificación`,
    previa: `Tu código de verificación es ${codigo}. Vence en 10 minutos.`,
  };
}

/** El código va seguido y solo en su bloque: así lo reconocen más fácil el celular y Gmail. */
export function codigoGrande(codigo: string): string {
  // Con 8 números y más separación, no entra en un celular de 320 px.
  const separacion = codigo.length > 6 ? 4 : 8;
  const estilo = `padding:24px 12px;${TINTA};font-size:42px;line-height:1.1;font-weight:700;letter-spacing:${separacion}px`;
  return tabla(
    `<tr>${celda(COLORES.lila, estilo, escapar(codigo), 'align="center"')}</tr>`,
    "margin:20px 0",
  );
}

export function botonWhatsApp(href: string, texto: string): string {
  const base = sitio();
  const icono = base
    ? `<img src="${escapar(base)}/mail/whatsapp.png" width="22" height="22" alt="" style="vertical-align:middle;border:0;margin-right:8px">`
    : "";
  const link = `<a href="${escapar(href)}" style="display:block;padding:15px 12px;${TINTA};font-size:16px;line-height:22px;font-weight:700;text-decoration:none">${icono}${escapar(texto)}</a>`;
  return tabla(
    `<tr>${celda(COLORES.whatsapp, "border-radius:8px", link, 'align="center"')}</tr>`,
    "margin:20px 0 10px",
  );
}

/** La foto achicada por el sitio. Con una que no es nuestra, el optimizador da error: va el pote. */
function direccionFoto(base: string, imagen: string | null): string {
  const nuestras = `${sinBarraFinal(process.env.SUPABASE_URL)}/storage/v1/object/public/`;
  return imagen?.startsWith(nuestras)
    ? `${base}/_next/image?url=${encodeURIComponent(imagen)}&w=128&q=75`
    : `${base}/mail/pote.png`;
}

function foto(imagen: string | null): string {
  const base = sitio();
  if (!base) return "";
  const img = `<img src="${escapar(direccionFoto(base, imagen))}" width="56" height="56" alt="" style="display:block;border:0;object-fit:contain">`;
  const marco = celda(
    COLORES.blanco,
    `border:1px solid ${COLORES.borde}`,
    img,
    'width="62" height="62" align="center"',
  );
  return `<td width="64" valign="top" style="padding:6px 12px 6px 0"><table ${TABLA}><tr>${marco}</tr></table></td>`;
}

function lineaCompra({ titulo, cantidad, subtotal, imagen }: LineaMail): string {
  const letra = `${TINTA};font-size:15px;line-height:1.35`;
  return (
    `<tr>${foto(imagen)}` +
    `<td valign="top" style="padding:8px 12px 8px 0;${letra}">${escapar(titulo)}<br><span style="color:${COLORES.suave}">Cantidad: ${cantidad}</span></td>` +
    `<td align="right" valign="top" style="padding:8px 0;${letra};font-weight:700;white-space:nowrap">${formatearPesos(subtotal)}</td></tr>`
  );
}

function filaTotal(etiqueta: string, monto: string, estilo = "padding:3px 0;font-size:15px"): string {
  return (
    `<tr><td style="${TINTA};${estilo}">${etiqueta}</td>` +
    `<td align="right" style="${TINTA};${estilo};white-space:nowrap">${monto}</td></tr>`
  );
}

export function detalleCompra(titulo: string, compra: Compra): string {
  const { lineas, subtotal, descuento, total } = compra;
  const totales = [
    descuento > 0 && filaTotal("Subtotal", formatearPesos(subtotal)),
    descuento > 0 && filaTotal("Descuento por transferencia", `-${formatearPesos(descuento)}`),
    filaTotal("Total", formatearPesos(total), "padding:6px 0 3px;font-size:20px;font-weight:700"),
  ].filter(Boolean);
  return (
    seccion(titulo) +
    tabla(lineas.map(lineaCompra).join("")) +
    tabla(totales.join(""), "margin:10px 0 12px")
  );
}

/** El final de los mails al cliente. `mensaje`: lo que queda escrito en el chat. */
export function pieCliente(whatsapp: string, mensaje: string): string {
  const link = linkWhatsApp(whatsapp, mensaje);
  if (!link) return "No respondas a este correo.";
  return `No respondas a este correo. Si necesitás ayuda, <a href="${escapar(link)}" style="color:${COLORES.acento};text-decoration:underline">escribinos por WhatsApp</a>.`;
}
