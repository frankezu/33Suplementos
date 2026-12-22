"use client";

import { useCarrito } from "@/components/carrito/use-carrito";
import { Grilla } from "@/components/layout/grilla";
import { TarjetaVariante } from "@/components/producto/tarjeta-variante";
import type { GrupoCategoria } from "@/lib/catalogo/categorias";

export function Catalogo({ grupos }: { grupos: GrupoCategoria[] }) {
  const { items, agregar } = useCarrito();
  return (
    <div className="flex flex-col gap-10">
      {grupos.map(({ nombre, ancla, variantes }) => (
        // El margen evita que el encabezado fijo tape el título al llegar desde un link.
        <section key={ancla} id={ancla} className="scroll-mt-32 sm:scroll-mt-20">
          <h2 className="mb-4 font-titulo text-2xl font-bold">{nombre}</h2>
          <Grilla>
            {variantes.map((v) => (
              <TarjetaVariante
                key={v.id}
                variante={v}
                agregado={items.some((item) => item.id === v.id)}
                onAgregar={() => agregar(v.id)}
              />
            ))}
          </Grilla>
        </section>
      ))}
    </div>
  );
}
