import "server-only";
import { Resend } from "resend";
import { titulo } from "@/lib/catalogo/variante";
import type { ConfigTienda } from "@/lib/config";
import { variableDeEntorno } from "@/lib/entorno";
import { formatearPesos } from "@/lib/formato";
import type { Linea } from "@/lib/pedidos/calculo";
import type { Cliente } from "@/lib/validaciones";
import { linkWhatsApp, textoComprobante } from "@/lib/whatsapp";

export type DatosMail = {
  pedidoId: number;
  cliente: Cliente;
  lineas: Linea[];
  subtotal: number;
  descuento: number;
  total: number;
  config: ConfigTienda;
};

export type Mail = { asunto: string; html: string };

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

/** Lista "Etiqueta: valor", sin los datos vacíos. */
function datos(filas: [etiqueta: string, valor: string][]): string {
  const items = filas
    .filter(([, valor]) => valor)
    .map(([etiqueta, valor]) => `<li>${etiqueta}: <strong>${escapar(valor)}</strong></li>`);
  return `<ul>${items.join("")}</ul>`;
}

function detalle({ lineas, subtotal, descuento, total }: DatosMail): string {
  const items = lineas.map(
    (l) =>
      `<li>${escapar(titulo(l.variante))} ×${l.cantidad}: ${formatearPesos(l.subtotal)}</li>`,
  );
  const totales = [
    descuento > 0 && `Subtotal: ${formatearPesos(subtotal)}`,
    descuento > 0 && `Descuento por transferencia: -${formatearPesos(descuento)}`,
    `<strong>Total: ${formatearPesos(total)}</strong>`,
  ].filter(Boolean);
  return `<ul>${items.join("")}</ul><p>${totales.join("<br>")}</p>`;
}

/** Aviso interno de pedido nuevo. Es el único mail que lleva el DNI. */
export function mailAviso(d: DatosMail): Mail {
  const variantes = d.lineas.map((l) => `#${l.variante.id} ×${l.cantidad}`).join(", ");
  return {
    asunto: `Pedido #${d.pedidoId} por ${formatearPesos(d.total)}`,
    html: [
      `<h1>Pedido #${d.pedidoId}</h1>`,
      datos([
        ["Nombre", d.cliente.nombre],
        ["Mail", d.cliente.mail],
        ["WhatsApp", d.cliente.whatsapp],
        ["DNI", d.cliente.dni],
      ]),
      detalle(d),
      `<p>Variantes de este pedido: ${variantes}</p>`,
      "<p>Falta verificar la transferencia.</p>",
    ].join("\n"),
  };
}

/** Confirmación para el cliente con los datos de pago y retiro. Nunca lleva el DNI. */
export function mailCliente(d: DatosMail): Mail {
  const link = linkWhatsApp(d.config.whatsappTienda, textoComprobante(d.pedidoId, d.total));
  return {
    asunto: `Tu pedido #${d.pedidoId} en 33 Suplementos`,
    html: [
      `<h1>Pedido #${d.pedidoId}</h1>`,
      `<p>Hola, ${escapar(d.cliente.nombre)}. Recibimos tu pedido.</p>`,
      detalle(d),
      "<h2>Cómo pagar</h2>",
      `<p>Transferí <strong>${formatearPesos(d.total)}</strong> a esta cuenta:</p>`,
      datos([
        ["Alias", d.config.alias],
        ["CVU", d.config.cvu],
        ["Titular", d.config.titular],
      ]),
      link && `<p><a href="${escapar(link)}">Enviar comprobante por WhatsApp</a><br>Adjuntá la foto o el PDF del comprobante en el chat.</p>`,
      "<h2>Retiro en el gimnasio</h2>",
      datos([
        ["Lugar", d.config.lugarRetiro],
        ["Dirección", d.config.direccionRetiro],
      ]),
      "<p>Coordiná con nosotros por WhatsApp el día y la hora.</p>",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export async function enviarMail(p: { para: string; asunto: string; html: string }): Promise<void> {
  const resend = new Resend(variableDeEntorno("RESEND_API_KEY"));
  const { error } = await resend.emails.send({
    from: variableDeEntorno("MAIL_FROM"),
    to: p.para,
    subject: p.asunto,
    html: p.html,
  });
  // Solo el tipo de error: el mensaje de Resend puede traer la dirección del cliente.
  if (error) {
    const mensaje = `No se pudo enviar el mail (${error.name})`;
    throw Object.assign(new Error(mensaje), { code: error.name });
  }
}
