// Sin servidor a propósito: lo usa la tarjeta de cada pedido.
import type { EstadoPedido } from "@/lib/admin/estados";

/** Lo que el cliente tiene que hacer ahora con ese pedido. */
export function accionDe(pedido: {
  estado: EstadoPedido;
  porTransferencia: boolean;
}): "pagar" | "coordinar" | null {
  if (pedido.estado === "pagado") return "coordinar";
  if (pedido.estado === "pendiente de pago" && pedido.porTransferencia) return "pagar";
  return null;
}
