"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { TarjetaOferta } from "@/components/producto/tarjeta-oferta";
import { envaseConNombre } from "@/lib/catalogo/envase";
import { porcentajeOferta } from "@/lib/catalogo/ofertas";
import { esSinFondo } from "@/lib/catalogo/productos";
import type { Variante } from "@/lib/catalogo/variante";

/** Ofertas del inicio, conectadas al carrito. Con una sola, ocupa todo el ancho. */
export function ListaOfertas({ variantes }: { variantes: Variante[] }) {
  const { items, agregar } = useCarrito();
  return (
    <ul className="isolate grid gap-y-8 lg:grid-cols-2 lg:gap-x-12">
      {variantes.map((v, i) => (
        <li key={v.id}>
          <TarjetaOferta
            marca={[v.marca, v.submarca].filter(Boolean).join(" ")}
            nombre={v.nombre}
            href={`/productos/${v.productoId}`}
            detalle={[v.sabor, v.tamano].filter(Boolean).join(" · ")}
            foto={esSinFondo(v.imagen) ? v.imagen : null}
            envase={envaseConNombre(v.tamano, i + 1)}
            precio={v.precio}
            precioOferta={v.precioOferta}
            porcentaje={porcentajeOferta(v)}
            agregado={items.some((item) => item.id === v.id)}
            onAgregar={() => agregar(v.id)}
          />
        </li>
      ))}
    </ul>
  );
}
