import type { PedidoAdmin } from "@/lib/admin/estados";

/** Qué se compró, en dos renglones: cuánto de qué y, más suave, la marca, el sabor y el tamaño. */
export function ItemPedido({ item }: { item: PedidoAdmin["items"][number] }) {
  return (
    <div className="min-w-0 wrap-break-word">
      <p>
        {item.cantidad} × {item.producto}
      </p>
      <p className="text-sm text-texto-suave">{item.detalle}</p>
    </div>
  );
}
