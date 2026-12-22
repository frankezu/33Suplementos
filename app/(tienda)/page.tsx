import { getCatalogo } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { Catalogo } from "./catalogo";

export const revalidate = 300;

export default async function Inicio() {
  return (
    <>
      <h1 className="sr-only">Productos</h1>
      <Catalogo grupos={agruparPorCategoria(await getCatalogo())} />
    </>
  );
}
