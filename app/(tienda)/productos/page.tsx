import type { Metadata } from "next";
import { Pagina } from "@/components/layout/pagina";
import { TituloSeccion } from "@/components/layout/titulo-seccion";
import { FilaProducto } from "@/components/producto/fila-producto";
import { getCatalogo } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { agruparPorProducto } from "@/lib/catalogo/productos";

export const metadata: Metadata = { title: "Productos" };
export const revalidate = 300;

export default async function PaginaProductos() {
  const grupos = agruparPorCategoria(await getCatalogo());
  return (
    <Pagina titulo={{ fuerte: "Todos", fino: "los suplementos" }}>
      <div className="flex flex-col gap-14 lg:gap-16">
        {grupos.map(({ nombre, ancla, variantes }) => (
          // El margen evita que el encabezado fijo tape el título al llegar desde un link.
          <section
            key={ancla}
            id={ancla}
            className="flex scroll-mt-24 flex-col gap-5 lg:scroll-mt-32 lg:gap-6"
          >
            <TituloSeccion fuerte={nombre} chico />
            <ul className="flex flex-col gap-3">
              {agruparPorProducto(variantes).map((p) => (
                <li key={p.id}>
                  <FilaProducto producto={p} href={`/productos/${p.id}`} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Pagina>
  );
}
