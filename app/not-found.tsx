import type { Metadata } from "next";
import { BotonLink } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";
import { Encabezado } from "./(tienda)/encabezado";

export const metadata: Metadata = { title: "Página no encontrada" };

/**
 * Para una dirección que no existe. Va fuera de `(tienda)`, que no la alcanza. Sin pie ni categorías,
 * que salen de la base: así queda armada de antemano y no la consulta quien prueba direcciones.
 */
export default function NoEncontrada() {
  return (
    <>
      <Encabezado categorias={[]} />
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 scroll-mt-28 flex-col px-4 outline-none"
      >
        <Pagina
          titulo={{ fuerte: "No encontramos", fino: "esta página" }}
          bajada="Puede que el link esté mal o que ya no exista."
        >
          <BotonLink href="/productos">Ir a comprar</BotonLink>
        </Pagina>
      </main>
    </>
  );
}
