import type { Metadata } from "next";
import { getCatalogo } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { ListaVariantes } from "../lista-variantes";

export const metadata: Metadata = { title: "Productos" };
export const revalidate = 300;

export default async function PaginaProductos() {
  const grupos = agruparPorCategoria(await getCatalogo());
  return (
    <>
      <h1 className="sr-only">Productos</h1>
      <div className="flex flex-col gap-10">
        {grupos.map(({ nombre, ancla, variantes }) => (
          // El margen evita que el encabezado fijo tape el título al llegar desde un link.
          <section key={ancla} id={ancla} className="scroll-mt-20 lg:scroll-mt-24">
            <h2 className="mb-4 font-titulo text-2xl font-bold">{nombre}</h2>
            <ListaVariantes variantes={variantes} />
          </section>
        ))}
      </div>
    </>
  );
}
