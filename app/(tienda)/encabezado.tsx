"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { useCarrito } from "@/components/carrito/use-carrito";
import { useHayCuenta } from "@/components/cuenta/use-cuenta";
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

export function Encabezado({ categorias }: { categorias: LinkCategoria[] }) {
  const { items } = useCarrito();
  const cuentaIniciada = useHayCuenta();
  const ruta = usePathname();
  const activa = useSyncExternalStore(
    alMoverse,
    () => medirActiva(categorias),
    () => null,
  );
  return (
    <Header
      cantidadCarrito={cantidadTotal(items)}
      cuentaIniciada={cuentaIniciada}
      categorias={categorias}
      enProductos={ruta === "/productos"}
      activa={activa}
      simple={ruta === "/carrito" || ruta === "/gracias"}
    />
  );
}
