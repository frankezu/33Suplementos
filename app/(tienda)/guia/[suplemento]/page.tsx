import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuiaSuplemento } from "@/components/guia/guia-suplemento";
import { Pagina } from "@/components/layout/pagina";
import { estudiosDe, GUIAS, LEYENDA_ANMAT } from "@/lib/guia";

export const revalidate = 300;
// Solo existen las guías escritas: cualquier otra dirección da "no encontrado".
export const dynamicParams = false;

type Props = { params: Promise<{ suplemento: string }> };

export function generateStaticParams() {
  return GUIAS.map((g) => ({ suplemento: g.ancla }));
}

async function buscar({ params }: Props) {
  const { suplemento } = await params;
  return GUIAS.find((g) => g.ancla === suplemento) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { conArticulo, bajada } = await buscar(props);
  return { title: `Qué es ${conArticulo}`, description: bajada };
}

export default async function PaginaGuia(props: Props) {
  const guia = await buscar(props);
  return (
    <Pagina titulo={{ fuerte: "¿Qué es", fino: `${guia.conArticulo}?` }} bajada={guia.bajada}>
      <GuiaSuplemento
        guia={guia}
        estudios={estudiosDe(guia)}
        guias={GUIAS.map((g) => ({
          nombre: g.nombre,
          href: `/guia/${g.ancla}`,
          actual: g === guia,
        }))}
        hrefProductos={`/productos#${guia.ancla}`}
        leyenda={LEYENDA_ANMAT}
      />
    </Pagina>
  );
}
