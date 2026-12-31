import { Check, Clock, ShoppingBag, X, type LucideIcon } from "lucide-react";
import { textoEstado, type EstadoPedido, type PedidoDeLista } from "@/lib/admin/estados";
import { cn } from "@/lib/utils";

/** Cómo se ve cada estado en todo el panel: la cantidad, la etiqueta y el botón que lleva a él. */
export const ASPECTO_ESTADO: Record<
  EstadoPedido,
  { Icono: LucideIcon; lleno: string; claro: string; hondo?: string }
> = {
  "pendiente de pago": { Icono: Clock, lleno: "bg-pendiente text-tiza hover:bg-pendiente/90", claro: "text-pendiente", hondo: "bg-pendiente-hondo" },
  pagado: { Icono: Check, lleno: "bg-pagado text-tiza hover:bg-pagado/90", claro: "text-pagado", hondo: "bg-pagado-hondo" },
  retirado: { Icono: ShoppingBag, lleno: "bg-retirado text-tiza hover:bg-accion-fuerte", claro: "text-retirado-claro" },
  cancelado: { Icono: X, lleno: "bg-cancelado text-tiza hover:bg-cancelado/90", claro: "text-cancelado-claro" },
};

/** El estado escrito, con su color y su ícono. */
export function EtiquetaEstado({
  pedido,
}: {
  pedido: Pick<PedidoDeLista, "estado" | "canceladoPorCliente">;
}) {
  const { Icono, claro } = ASPECTO_ESTADO[pedido.estado];
  return (
    <span className={cn("flex items-center gap-1.5 font-bold", claro)}>
      <Icono aria-hidden className="size-4 shrink-0" strokeWidth={3} />
      <span className="first-letter:uppercase">{textoEstado(pedido)}</span>
    </span>
  );
}
