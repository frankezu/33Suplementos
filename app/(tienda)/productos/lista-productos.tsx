"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { TarjetaProducto } from "@/components/producto/tarjeta-producto";
import { nombreConSubmarca, type Producto } from "@/lib/catalogo/productos";
import { linkWhatsApp, textoConsultaStock } from "@/lib/whatsapp";

type ListaProductosProps = {
  productos: Producto[];
  /** Es la primera categoría: su primera fila se ve apenas se abre la página. */
  primera: boolean;
  /** Para consultar por lo agotado. Vacío si la tienda no lo tiene cargado. */
  whatsapp: string;
};

/** La fila más larga, en computadora. */
const POR_FILA = 4;

/** Tarjetas de una categoría, conectadas al carrito. */
export function ListaProductos({ productos, primera, whatsapp }: ListaProductosProps) {
  const { items, agregar, cambiarCantidad } = useCarrito();
  const cantidades = Object.fromEntries(items.map((item) => [item.id, item.cantidad]));
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
      {productos.map((p, i) => (
        <li key={p.id}>
          <TarjetaProducto
            producto={p}
            href={`/productos/${p.id}`}
            cantidades={cantidades}
            onAgregar={(id) => agregar(id)}
            onCambiar={cambiarCantidad}
            linkStock={linkWhatsApp(
              whatsapp,
              textoConsultaStock(`${p.marca} ${nombreConSubmarca(p)}`),
            )}
            arriba={primera && i < POR_FILA}
          />
        </li>
      ))}
    </ul>
  );
}
