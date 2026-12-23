import { formatearPesos } from "@/lib/formato";

/** Link que abre el chat con un mensaje escrito. Null si no hay número cargado. */
export function linkWhatsApp(numero: string, texto: string): string | null {
  const digitos = numero.replace(/\D/g, "");
  if (!digitos) return null;
  return `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`;
}

export function textoConsulta(): string {
  return "Hola, tengo una consulta sobre 33 Suplementos.";
}

/** Desde la página de un producto. */
export function textoConsultaProducto(producto: string): string {
  return `Hola, tengo una consulta sobre ${producto}.`;
}

export function textoEntrega(pedidoId: number, total: number): string {
  return `Hola, quiero coordinar la entrega del pedido #${pedidoId} por ${formatearPesos(total)}.`;
}

export function textoComprobante(pedidoId: number, total: number): string {
  return `Hola, te envío el comprobante del pedido #${pedidoId} por ${formatearPesos(total)}.`;
}
