"use client";

import { BarraCarrito } from "@/components/carrito/barra-carrito";
import { useCarrito } from "@/components/carrito/use-carrito";
import { cantidadTotal } from "@/lib/carrito";

export function Barra() {
  const { items } = useCarrito();
  return <BarraCarrito cantidad={cantidadTotal(items)} />;
}
