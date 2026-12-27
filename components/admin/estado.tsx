import { Check, Clock, ShoppingBag, X, type LucideIcon } from "lucide-react";
import type { EstadoPedido } from "@/lib/admin/estados";
import { cn } from "@/lib/utils";

/** Cómo se ve cada estado en todo el panel: la pestaña, la etiqueta y el botón que lleva a él. */
export const ASPECTO_ESTADO: Record<
  EstadoPedido,
  { Icono: LucideIcon; lleno: string; claro: string }
> = {
  "pendiente de pago": { Icono: Clock, lleno: "bg-pendiente text-fondo hover:bg-pendiente/90", claro: "text-pendiente" },
  pagado: { Icono: Check, lleno: "bg-pagado text-fondo hover:bg-pagado/90", claro: "text-pagado" },
  retirado: { Icono: ShoppingBag, lleno: "bg-retirado text-texto hover:bg-accion-fuerte", claro: "text-retirado-claro" },
  cancelado: { Icono: X, lleno: "bg-cancelado text-texto hover:bg-cancelado/90", claro: "text-cancelado-claro" },
};

/** El estado escrito, con su color y su ícono. */
export function EtiquetaEstado({ estado }: { estado: EstadoPedido }) {
  const { Icono, claro } = ASPECTO_ESTADO[estado];
  return (
    <span className={cn("inline-flex items-center gap-1.5 align-bottom font-bold", claro)}>
      <Icono aria-hidden className="size-4 shrink-0" strokeWidth={3} />
      {estado}
    </span>
  );
}
