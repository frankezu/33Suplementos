"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useCarrito } from "@/components/carrito/use-carrito";
import { Header, type LinkCategoria } from "@/components/layout/header";
import { cantidadTotal } from "@/lib/carrito";
import { categoriaALaVista } from "@/lib/categoria-a-la-vista";

function alMoverse(avisar: () => void) {
  window.addEventListener("scroll", avisar, { passive: true });
  window.addEventListener("resize", avisar);
  return () => {
    window.removeEventListener("scroll", avisar);
    window.removeEventListener("resize", avisar);
  };
}

/** Mide dónde quedó cada sección de la lista. Fuera de `/productos` no hay ninguna. */
function medirActiva(categorias: LinkCategoria[]): string | null {
  return categoriaALaVista(
    categorias.flatMap(({ ancla }) => {
      const seccion = document.getElementById(ancla);
      return seccion ? [{ ancla, arriba: seccion.getBoundingClientRect().top }] : [];
    }),
  );
}

type EncabezadoProps = { categorias: LinkCategoria[]; descuento: number };

export function Encabezado({ categorias, descuento }: EncabezadoProps) {
  const { items } = useCarrito();
  const ruta = usePathname();
  const activa = useSyncExternalStore(
    alMoverse,
    () => medirActiva(categorias),
    () => null,
  );
  return (
    <Header
      cantidadCarrito={cantidadTotal(items)}
      categorias={categorias}
      descuento={descuento}
      enProductos={ruta === "/productos"}
      activa={activa}
      simple={ruta === "/carrito" || ruta === "/gracias"}
    />
  );
}
