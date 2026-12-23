"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { FichaProducto } from "@/components/producto/ficha-producto";

type FichaProps = Omit<React.ComponentProps<typeof FichaProducto>, "enCarrito" | "onAgregar">;

/** Página de un producto, conectada al carrito. */
export function Ficha(props: FichaProps) {
  const { items, agregar } = useCarrito();
  return (
    <FichaProducto
      {...props}
      enCarrito={items.map((item) => item.id)}
      onAgregar={(id) => agregar(id)}
    />
  );
}
