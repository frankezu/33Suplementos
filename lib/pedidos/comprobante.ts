import type { PedidoConfirmado } from "@/app/api/checkout/route";
import { formatearPesos } from "@/lib/formato";

export type DatosComprobante = Omit<PedidoConfirmado, "whatsappTienda">;

// Un PDF no puede usar los colores de `globals.css`: son los mismos de la paleta, en RGB de 0 a 1.
const TINTA = "0.059 0.043 0.118";
const LAVANDA = "0.812 0.788 0.961";
const HIELO = "0.973 0.969 0.996";
const GRIS = "0.35 0.38 0.47";

// Medidas en puntos (72 por pulgada), desde abajo a la izquierda de una hoja A4.
const ANCHO = 595;
const ALTO = 842;
const MARGEN = 56;
const FRANJA = 84;

type Estilo = { tamano?: number; negrita?: boolean; color?: string };

/**
 * Detalle del pedido en PDF. No es un comprobante de compra: la transferencia todavía no se
 * confirmó. No lleva datos del cliente.
 */
export function comprobantePdf(p: DatosComprobante): Uint8Array<ArrayBuffer> {
  const hoja = crearHoja();

  hoja.texto(`Comprobante del pedido #${p.pedidoId}`, { tamano: 20, negrita: true });
  if (p.fecha) hoja.texto(textoFecha(p.fecha), { color: GRIS });
  hoja.texto("Estado: pendiente de pago", { negrita: true });

  hoja.titulo("Tu pedido");
  for (const { cantidad, titulo, subtotal } of p.lineas) {
    hoja.fila(`${cantidad} x ${titulo}`, formatearPesos(subtotal));
  }
  hoja.espacio(8);
  if (p.descuento > 0) {
    hoja.fila("Descuento por transferencia", `-${formatearPesos(p.descuento)}`, { color: GRIS });
  }
  hoja.fila("Total", formatearPesos(p.total), { tamano: 15, negrita: true });

  hoja.bloque("Datos para transferir", [
    ["Alias", p.alias],
    ["CVU", p.cvu],
    ["Titular", p.titular],
  ]);
  hoja.bloque("Retiro", [
    ["Lugar", p.lugarRetiro],
    ["Dirección", p.direccionRetiro],
  ]);

  hoja.espacio(24);
  hoja.texto("Este comprobante no confirma el pago ni es una factura.", { color: GRIS });
  return armarPdf(hoja.paginas, `Pedido #${p.pedidoId}`);
}

function textoFecha(fecha: string): string {
  return new Date(fecha).toLocaleString("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

/** Escribe de arriba hacia abajo y pasa de página cuando no entra más. */
function crearHoja() {
  const paginas: string[] = [];
  let y = 0;

  function escribir(texto: string, x: number, altura: number, estilo: Estilo) {
    const { tamano = 11, negrita = false, color = TINTA } = estilo;
    paginas[paginas.length - 1] +=
      `BT /${negrita ? "F2" : "F1"} ${tamano} Tf ${color} rg ${x.toFixed(2)} ${altura} Td (${escapar(texto)}) Tj ET\n`;
  }

  function nuevaPagina() {
    paginas.push(`${TINTA} rg 0 ${ALTO - FRANJA} ${ANCHO} ${FRANJA} re f\n`);
    const base = ALTO - FRANJA / 2 - 8;
    escribir("33", MARGEN, base, { tamano: 24, negrita: true, color: HIELO });
    escribir("Suplementos", MARGEN + anchoNumero("33 ", 24), base, { tamano: 24, color: LAVANDA });
    y = ALTO - FRANJA - 44;
  }

  /** Reserva un renglón y devuelve su altura. */
  function renglon(tamano = 11): number {
    if (y < MARGEN) nuevaPagina();
    const altura = y;
    y -= Math.round(tamano * 1.6);
    return altura;
  }

  const hoja = {
    paginas,
    espacio(puntos: number) {
      y -= puntos;
    },
    texto(texto: string, estilo: Estilo = {}) {
      for (const parte of partir(texto, 70)) {
        escribir(parte, MARGEN, renglon(estilo.tamano), estilo);
      }
    },
    titulo(texto: string) {
      hoja.espacio(18);
      hoja.texto(texto, { tamano: 14, negrita: true });
    },
    /** Texto a la izquierda y monto a la derecha. */
    fila(texto: string, monto: string, estilo: Estilo = {}) {
      partir(texto, 60).forEach((parte, i) => {
        const altura = renglon(estilo.tamano);
        escribir(parte, MARGEN, altura, estilo);
        if (i > 0) return;
        const x = ANCHO - MARGEN - anchoNumero(monto, estilo.tamano ?? 11);
        escribir(monto, x, altura, estilo);
      });
    },
    /** Los datos vacíos no se muestran, y sin ninguno tampoco el título. */
    bloque(titulo: string, datos: [etiqueta: string, valor: string][]) {
      const cargados = datos.filter(([, valor]) => valor);
      if (cargados.length === 0) return;
      hoja.titulo(titulo);
      for (const [etiqueta, valor] of cargados) hoja.texto(`${etiqueta}: ${valor}`);
    },
  };

  nuevaPagina();
  return hoja;
}

/** Ancho en Helvetica, normal o negrita, de un texto con números, "$", ".", "-" y espacios. */
function anchoNumero(texto: string, tamano: number): number {
  const anchos: Record<string, number> = { ".": 278, " ": 278, "-": 333 };
  return ([...texto].reduce((suma, letra) => suma + (anchos[letra] ?? 556), 0) * tamano) / 1000;
}

/** Corta en renglones sin partir palabras, salvo que una sola no entre. */
function partir(texto: string, maximo: number): string[] {
  const trozo = RegExp(`.{1,${maximo}}`, "gu");
  const palabras = texto.split(/\s+/).flatMap((palabra) => palabra.match(trozo) ?? []);
  const renglones = [""];
  for (const palabra of palabras) {
    const ultimo = renglones[renglones.length - 1];
    const junto = ultimo ? `${ultimo} ${palabra}` : palabra;
    if (junto.length <= maximo) renglones[renglones.length - 1] = junto;
    else renglones.push(palabra);
  }
  return renglones;
}

/** Deja solo letras que tiene la fuente del PDF (español incluido) y protege los paréntesis. */
function escapar(texto: string): string {
  return texto
    .replace(/\s/g, " ")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7e\xa1-\xff]/gu, "?")
    .replace(/[\\()]/g, "\\$&");
}

/** Arma el archivo: https://opensource.adobe.com/dc-acrobat-sdk-docs/pdfstandards/pdfreference1.4.pdf */
function armarPdf(paginas: string[], titulo: string): Uint8Array<ArrayBuffer> {
  const fuente = (nombre: string) =>
    `<< /Type /Font /Subtype /Type1 /BaseFont /${nombre} /Encoding /WinAnsiEncoding >>`;
  // Cada página usa dos objetos, después de los cinco primeros: la página y su contenido.
  const numero = (i: number) => 6 + i * 2;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R /Lang (es-AR) >>",
    `<< /Type /Pages /Kids [${paginas.map((_, i) => `${numero(i)} 0 R`).join(" ")}] /Count ${paginas.length} >>`,
    fuente("Helvetica"),
    fuente("Helvetica-Bold"),
    `<< /Title (${escapar(titulo)}) >>`,
    ...paginas.flatMap((contenido, i) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${numero(i) + 1} 0 R >>`,
      `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`,
    ]),
  ];

  let pdf = "%PDF-1.4\n";
  const posiciones = objetos.map((objeto, i) => {
    const posicion = pdf.length;
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return `${String(posicion).padStart(10, "0")} 00000 n \n`;
  });
  const inicio = pdf.length;
  const cantidad = objetos.length + 1;
  pdf += `xref\n0 ${cantidad}\n0000000000 65535 f \n${posiciones.join("")}`;
  pdf += `trailer\n<< /Size ${cantidad} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${inicio}\n%%EOF\n`;

  // Un byte por letra: `escapar` ya dejó solo las que entran.
  return Uint8Array.from(pdf, (letra) => letra.charCodeAt(0));
}
