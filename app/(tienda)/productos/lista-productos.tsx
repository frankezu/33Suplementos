"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { TarjetaProducto } from "@/components/producto/tarjeta-producto";
import type { Producto } from "@/lib/catalogo/productos";

type ListaProductosProps = {
  productos: Producto[];
  /** Es la primera categoría: su primera fila se ve apenas se abre la página. */
  primera: boolean;
};

/** La fila más larga, en computadora. */
const POR_FILA = 4;

/** Tarjetas de una categoría, conectadas al carrito. */
export function ListaProductos({ productos, primera }: ListaProductosProps) {
  const { items, agregar } = useCarrito();
  const enCarrito = items.map((item) => item.id);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
      {productos.map((p, i) => (
        <li key={p.id}>
          <TarjetaProducto
            producto={p}
            href={`/productos/${p.id}`}
            enCarrito={enCarrito}
            onAgregar={(id) => agregar(id)}
            arriba={primera && i < POR_FILA}
          />
        </li>
      ))}
    </ul>
  );
}
