import "server-only";
import { formatearPesos } from "@/lib/formato";
import type { Mail } from "@/lib/mail";
import {
  avisoDeCodigo,
  codigoGrande,
  encabezado,
  escapar,
  parrafo,
  pieCliente,
  plantilla,
} from "@/lib/plantilla-mail";
import { textoConsulta } from "@/lib/whatsapp";

const PIE_TIENDA = "Aviso para la tienda.";

/** El código para comprar o ver los pedidos. Va en el asunto para verlo sin abrir el mail. */
export function mailCodigoCliente(codigo: string, whatsapp: string): Mail {
  const { asunto, previa } = avisoDeCodigo(codigo);
  return {
    asunto,
    html: plantilla({
      previa,
      cuerpo: [
        encabezado("Tu código de verificación"),
        parrafo("Escribilo en la página para confirmar que este mail es tuyo."),
        codigoGrande(codigo),
        parrafo("<strong>Vence en 10 minutos.</strong>"),
        parrafo(
          "Si no lo pediste, no hagas nada. Nadie de la tienda te lo va a pedir.",
          "suave",
        ),
      ].join("\n"),
      pie: pieCliente(whatsapp, textoConsulta()),
    }),
  };
}

/** Para la tienda, cuando ya no se envían más códigos ese día. */
export function mailTopeDeCodigos(tope: number): Mail {
  const asunto = "Se llegó al tope de códigos de hoy";
  return {
    asunto,
    html: plantilla({
      previa: "Por ahora, los clientes nuevos solo pueden comprar por WhatsApp.",
      cuerpo: [
        encabezado(asunto),
        parrafo(
          `En las últimas 24 horas se enviaron ${tope} códigos para ingresar, el máximo por día. Por ahora, quien no tenga la cuenta iniciada no puede comprar en la página: le ofrece escribirte por WhatsApp.`,
        ),
        parrafo(
          "Avisale a quien arma la página: si no hubo tantas ventas, puede ser un programa automático.",
        ),
      ].join("\n"),
      pie: PIE_TIENDA,
    }),
  };
}

/** Para la tienda: puede haber recibido la transferencia sin haberla marcado todavía. */
export function mailCancelado(p: { id: number; nombre: string; total: number }): Mail {
  return {
    asunto: `Pedido #${p.id} cancelado por el cliente`,
    html: plantilla({
      previa: "Si ya habías recibido la transferencia, hay que devolverla.",
      cuerpo: [
        encabezado(`Pedido #${p.id} cancelado`),
        parrafo(
          `${escapar(p.nombre)} canceló el pedido #${p.id} (${formatearPesos(p.total)}). Si ya habías recibido la transferencia, escribile para devolvérsela.`,
        ),
      ].join("\n"),
      pie: PIE_TIENDA,
    }),
  };
}
