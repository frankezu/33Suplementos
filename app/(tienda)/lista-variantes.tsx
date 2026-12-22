"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { Grilla } from "@/components/layout/grilla";
import { TarjetaVariante } from "@/components/producto/tarjeta-variante";
import { porcentajeOferta } from "@/lib/catalogo/ofertas";
import type { Variante } from "@/lib/catalogo/variante";

/** Grilla de productos conectada al carrito. */
export function ListaVariantes({ variantes }: { variantes: Variante[] }) {
  const { items, agregar } = useCarrito();
  return (
    <Grilla>
      {variantes.map((v) => (
        <TarjetaVariante
          key={v.id}
          variante={v}
          porcentajeOferta={porcentajeOferta(v)}
          agregado={items.some((item) => item.id === v.id)}
          onAgregar={() => agregar(v.id)}
        />
      ))}
    </Grilla>
  );
}
