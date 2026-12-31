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

/** Desde el pie de los mails de un pedido. */
export function textoConsultaPedido(pedidoId: number): string {
  return `Hola, tengo una consulta sobre mi pedido #${pedidoId}.`;
}

/** Para un producto agotado. No da por hecho que vuelve: la tienda puede ofrecer otro. */
export function textoConsultaStock(producto: string): string {
  return `Hola, quería consultar por el stock de ${producto}.`;
}

/** Para quien no recibe el código: la venta sigue por WhatsApp. */
export function textoCompraSinCodigo(productos: string[]): string {
  const lista = productos.length > 0 ? `: ${productos.join(", ")}` : "";
  return `Hola, quiero hacer un pedido y no me llega el código${lista}.`;
}

/** Lo mismo desde "Mi cuenta", sin comprar. */
export function textoSinCodigo(): string {
  return "Hola, no me llega el código para ver mis pedidos.";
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
