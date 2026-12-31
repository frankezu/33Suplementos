import "server-only";
import { Resend } from "resend";
import { titulo } from "@/lib/catalogo/variante";
import type { ConfigTienda } from "@/lib/config";
import { completarNumero, textoTelefono } from "@/lib/contacto";
import { variableDeEntorno } from "@/lib/entorno";
import { formatearDni, formatearPesos } from "@/lib/formato";
import type { Linea } from "@/lib/pedidos/calculo";
import {
  botonWhatsApp,
  COLORES,
  datos,
  detalleCompra,
  encabezado,
  escapar,
  parrafo,
  pieCliente,
  plantilla,
  seccion,
  sitio,
  type Compra,
} from "@/lib/plantilla-mail";
import type { Cliente } from "@/lib/validaciones";
import {
  linkWhatsApp,
  textoComprobante,
  textoConsultaPedido,
  textoEntrega,
} from "@/lib/whatsapp";

export type DatosMail = {
  pedidoId: number;
  cliente: Cliente;
  lineas: Linea[];
  subtotal: number;
  descuento: number;
  total: number;
  config: ConfigTienda;
};

export type DatosPago = Compra & {
  pedidoId: number;
  nombre: string;
  config: Pick<ConfigTienda, "whatsappTienda" | "lugarRetiro" | "direccionRetiro">;
};

export type Mail = { asunto: string; html: string };

const compra = (d: DatosMail): Compra => ({
  ...d,
  lineas: d.lineas.map((l) => ({
    titulo: titulo(l.variante),
    cantidad: l.cantidad,
    subtotal: l.subtotal,
    imagen: l.variante.imagen,
  })),
});

const COORDINAR = "Coordiná con nosotros por WhatsApp el día y la hora.";

const lugar = (config: DatosPago["config"]) =>
  datos([
    ["Lugar", config.lugarRetiro],
    ["Dirección", config.direccionRetiro],
  ]);

const pie = (config: DatosPago["config"], pedidoId: number) =>
  pieCliente(config.whatsappTienda, textoConsultaPedido(pedidoId));

/** Link a "Mi cuenta". Vacío si no está cargada la dirección del sitio. */
function verPedido(): string {
  const base = sitio();
  if (!base) return "";
  return parrafo(
    `<a href="${escapar(base)}/cuenta" style="color:${COLORES.acento};text-decoration:underline">Mirá el estado de tu pedido</a>`,
  );
}

/** Aviso interno de pedido nuevo. Es el único mail que lleva el DNI. */
export function mailAviso(d: DatosMail): Mail {
  const asunto = `Pedido #${d.pedidoId} por ${formatearPesos(d.total)}`;
  const variantes = d.lineas.map((l) => `#${l.variante.id} ×${l.cantidad}`).join(", ");
  return {
    asunto,
    html: plantilla({
      previa: "Falta verificar la transferencia.",
      cuerpo: [
        encabezado(asunto),
        parrafo("Falta verificar la transferencia."),
        datos(
          [
            ["Nombre", d.cliente.nombre],
            ["Mail", d.cliente.mail],
            ["WhatsApp", textoTelefono(completarNumero(d.cliente.whatsapp))],
            ["DNI", formatearDni(d.cliente.dni)],
          ],
          { caja: true },
        ),
        detalleCompra("Compra", compra(d)),
        parrafo(`Variantes de este pedido: ${variantes}`, "suave"),
      ].join("\n"),
      pie: "Aviso para la tienda.",
    }),
  };
}

/** Confirmación para el cliente con los datos de pago y retiro. Nunca lleva el DNI. */
export function mailCliente(d: DatosMail): Mail {
  const { config, pedidoId } = d;
  const total = formatearPesos(d.total);
  const link = linkWhatsApp(config.whatsappTienda, textoComprobante(pedidoId, d.total));
  const cuenta = datos(
    [
      ["Alias", config.alias],
      ["CVU", config.cvu],
      ["Titular", config.titular],
    ],
    { caja: true },
  );
  return {
    asunto: `Tu pedido #${pedidoId} en 33 Suplementos`,
    html: plantilla({
      previa: `Falta el pago: transferí ${total}.`,
      cuerpo: [
        encabezado(`Recibimos tu pedido #${pedidoId}`),
        parrafo(
          `Hola, ${escapar(d.cliente.nombre)}. Para completarlo, transferí <strong>${total}</strong>${cuenta ? " a esta cuenta:" : "."}`,
        ),
        cuenta,
        link && botonWhatsApp(link, "Enviar comprobante por WhatsApp"),
        link && parrafo("Adjuntá la foto o el PDF del comprobante en el chat.", "chico"),
        detalleCompra("Tu compra", compra(d)),
        verPedido(),
        seccion("Retiro en el gimnasio"),
        lugar(config),
        parrafo(COORDINAR),
      ]
        .filter(Boolean)
        .join("\n"),
      pie: pie(config, pedidoId),
    }),
  };
}

/** Para el cliente, cuando la tienda ya vio la transferencia. Nunca lleva el DNI. */
export function mailPago(d: DatosPago): Mail {
  const { config, pedidoId } = d;
  const link = linkWhatsApp(config.whatsappTienda, textoEntrega(pedidoId, d.total));
  const donde = lugar(config);
  return {
    asunto: `Recibimos tu pago del pedido #${pedidoId}`,
    html: plantilla({
      previa: "Ya podés coordinar el retiro.",
      cuerpo: [
        encabezado("Recibimos tu pago"),
        parrafo(
          `Hola, ${escapar(d.nombre)}. Ya confirmamos tu transferencia de <strong>${formatearPesos(d.total)}</strong> del pedido #${pedidoId}.`,
        ),
        link ? botonWhatsApp(link, "Coordinar entrega por WhatsApp") : parrafo(COORDINAR),
        donde && seccion("Retiro en el gimnasio") + donde,
        detalleCompra("Tu compra", d),
        verPedido(),
      ]
        .filter(Boolean)
        .join("\n"),
      pie: pie(config, pedidoId),
    }),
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
