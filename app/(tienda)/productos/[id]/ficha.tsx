"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { FichaProducto } from "@/components/producto/ficha-producto";

type FichaProps = Omit<
  React.ComponentProps<typeof FichaProducto>,
  "cantidades" | "onAgregar" | "onCambiar"
>;

/** Página de un producto, conectada al carrito. */
export function Ficha(props: FichaProps) {
  const { items, agregar, cambiarCantidad } = useCarrito();
  return (
    <FichaProducto
      {...props}
      cantidades={Object.fromEntries(items.map((item) => [item.id, item.cantidad]))}
      onAgregar={(id) => agregar(id)}
      onCambiar={cambiarCantidad}
    />
  );
}
