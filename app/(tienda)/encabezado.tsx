"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { Header, type LinkCategoria } from "@/components/layout/header";
import { cantidadTotal } from "@/lib/carrito";

export function Encabezado({ categorias }: { categorias: LinkCategoria[] }) {
  const { items } = useCarrito();
  return <Header cantidadCarrito={cantidadTotal(items)} categorias={categorias} />;
}
