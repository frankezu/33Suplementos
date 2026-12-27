import "server-only";
import { Resend } from "resend";
import { titulo } from "@/lib/catalogo/variante";
import type { ConfigTienda } from "@/lib/config";
import { variableDeEntorno } from "@/lib/entorno";
import { formatearPesos } from "@/lib/formato";
import type { Linea } from "@/lib/pedidos/calculo";
import type { Cliente } from "@/lib/validaciones";
import { linkWhatsApp, textoComprobante, textoEntrega } from "@/lib/whatsapp";

export type DatosMail = {
  pedidoId: number;
  cliente: Cliente;
  lineas: Linea[];
  subtotal: number;
  descuento: number;
  total: number;
  config: ConfigTienda;
};

type Compra = {
  lineas: { titulo: string; cantidad: number; subtotal: number }[];
  subtotal: number;
  descuento: number;
  total: number;
};

export type DatosPago = Compra & {
  pedidoId: number;
  nombre: string;
  config: Pick<ConfigTienda, "whatsappTienda" | "lugarRetiro" | "direccionRetiro">;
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
  return items.length > 0 ? `<ul>${items.join("")}</ul>` : "";
}

const compra = (d: DatosMail): Compra => ({
  ...d,
  lineas: d.lineas.map((l) => ({ ...l, titulo: titulo(l.variante) })),
});

function detalle({ lineas, subtotal, descuento, total }: Compra): string {
  const items = lineas.map(
    (l) => `<li>${escapar(l.titulo)} ×${l.cantidad}: ${formatearPesos(l.subtotal)}</li>`,
  );
  const totales = [
    descuento > 0 && `Subtotal: ${formatearPesos(subtotal)}`,
    descuento > 0 && `Descuento por transferencia: -${formatearPesos(descuento)}`,
    `<strong>Total: ${formatearPesos(total)}</strong>`,
  ].filter(Boolean);
  return `<ul>${items.join("")}</ul><p>${totales.join("<br>")}</p>`;
}

const retiro = (config: DatosPago["config"]) => [
  "<h2>Retiro en el gimnasio</h2>",
  datos([
    ["Lugar", config.lugarRetiro],
    ["Dirección", config.direccionRetiro],
  ]),
];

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
      detalle(compra(d)),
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
      detalle(compra(d)),
      "<h2>Cómo pagar</h2>",
      `<p>Transferí <strong>${formatearPesos(d.total)}</strong> a esta cuenta:</p>`,
      datos([
        ["Alias", d.config.alias],
        ["CVU", d.config.cvu],
        ["Titular", d.config.titular],
      ]),
      link && `<p><a href="${escapar(link)}">Enviar comprobante por WhatsApp</a><br>Adjuntá la foto o el PDF del comprobante en el chat.</p>`,
      ...retiro(d.config),
      "<p>Coordiná con nosotros por WhatsApp el día y la hora.</p>",
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** Para el cliente, cuando la tienda ya vio la transferencia. Nunca lleva el DNI. */
export function mailPago(d: DatosPago): Mail {
  const link = linkWhatsApp(d.config.whatsappTienda, textoEntrega(d.pedidoId, d.total));
  const coordinar = link
    ? `<a href="${escapar(link)}">Coordiná con nosotros por WhatsApp</a>`
    : "Coordiná con nosotros por WhatsApp";
  return {
    asunto: `Recibimos tu pago del pedido #${d.pedidoId}`,
    html: [
      `<h1>Pedido #${d.pedidoId}</h1>`,
      `<p>Hola, ${escapar(d.nombre)}. Ya confirmamos tu transferencia de <strong>${formatearPesos(d.total)}</strong>.</p>`,
      detalle(d),
      ...retiro(d.config),
      `<p>${coordinar} el día y la hora.</p>`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** `clave`: con la misma, Resend no manda el mail dos veces en un día. */
export async function enviarMail(p: {
  para: string;
  asunto: string;
  html: string;
  clave?: string;
}): Promise<void> {
  const resend = new Resend(variableDeEntorno("RESEND_API_KEY"));
  const mail = {
    from: variableDeEntorno("MAIL_FROM"),
    to: p.para,
    subject: p.asunto,
    html: p.html,
  };
  const { error } = p.clave
    ? await resend.emails.send(mail, { idempotencyKey: p.clave })
    : await resend.emails.send(mail);
  // Con esa clave ya salió uno con otro texto: no hace falta mandarlo de nuevo.
  if (error?.name === "invalid_idempotent_request") return;
  // Solo el tipo de error: el mensaje de Resend puede traer la dirección del cliente.
  if (error) {
    const mensaje = `No se pudo enviar el mail (${error.name})`;
    throw Object.assign(new Error(mensaje), { code: error.name });
  }
}
