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

/** Desde la lista de productos, para quien no sabe cuál llevar. */
export function textoAyudaElegir(): string {
  return "Hola, ¿me ayudan a elegir un suplemento?";
}

/** Desde la página de un producto. */
export function textoConsultaProducto(producto: string): string {
  return `Hola, tengo una consulta sobre ${producto}.`;
}

/** Para un producto agotado. */
export function textoAviso(producto: string): string {
  return `Hola, ¿me avisan cuando vuelva ${producto}?`;
}

export function textoEntrega(pedidoId: number, total: number): string {
  return `Hola, quiero coordinar la entrega del pedido #${pedidoId} por ${formatearPesos(total)}.`;
}

export function textoComprobante(pedidoId: number, total: number): string {
  return `Hola, te envío el comprobante del pedido #${pedidoId} por ${formatearPesos(total)}.`;
}

/** Lo que escribe la tienda a quien compró, desde el panel. */
export function textoAlCliente(nombre: string, pedidoId: number): string {
  const [primero] = nombre.trim().split(/\s+/);
  return `Hola ${primero}, te escribimos de 33 Suplementos por tu pedido #${pedidoId}.`;
}
