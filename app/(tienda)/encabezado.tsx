"use client";

import { usePathname } from "next/navigation";
import { useCarrito } from "@/components/carrito/use-carrito";
import { Header, type LinkCategoria } from "@/components/layout/header";
import { cantidadTotal } from "@/lib/carrito";

export function Encabezado({ categorias }: { categorias: LinkCategoria[] }) {
  const { items } = useCarrito();
  const enProductos = usePathname() === "/productos";
  return (
    <Header
      cantidadCarrito={cantidadTotal(items)}
      categorias={categorias}
      enProductos={enProductos}
    />
  );
}
