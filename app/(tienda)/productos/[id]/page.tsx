import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { agruparPorProducto, disponibles, opcionInicial } from "@/lib/catalogo/productos";
import { baseDelSitio, descripcionProducto, openGraph } from "@/lib/compartir";
import { datosDeProducto, enScript } from "@/lib/google";
import { linkGuia } from "@/lib/guia";
import { linkMaps } from "@/lib/maps";
import { linkWhatsApp, textoConsultaProducto, textoConsultaStock } from "@/lib/whatsapp";
import { Ficha } from "./ficha";

export const revalidate = 300;

type Props = { params: Promise<{ id: string }> };

/** Las páginas de lo que hay hoy se arman al publicar; las nuevas, en la primera visita. */
export async function generateStaticParams() {
  return agruparPorProducto(await getCatalogo()).map((p) => ({ id: String(p.id) }));
}

async function buscar({ params }: Props) {
  const { id } = await params;
  const variantes = await getCatalogo();
  // Compara como texto: "7abc" o "007" no son el producto 7.
  const producto = agruparPorProducto(variantes).find((p) => String(p.id) === id);
  if (!producto) notFound();
  const categoria = agruparPorCategoria(variantes).find((c) => c.nombre === producto.categoria)!;
  const nombre = [producto.marca, producto.submarca, producto.nombre].filter(Boolean).join(" ");
  const opciones = variantes.filter((v) => v.productoId === producto.id);
  return { producto, categoria, nombre, opciones };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { producto, nombre } = await buscar(props);
  return {
    title: nombre,
    description: descripcionProducto(producto),
    openGraph: openGraph(opcionInicial(producto).imagen),
  };
}

export default async function PaginaProducto(props: Props) {
  const [{ producto, categoria, nombre, opciones }, config] = await Promise.all([
    buscar(props),
    getConfig(),
  ]);
  const { descuentoTransferencia: pct } = config;
  const agotado = disponibles(producto).length === 0;
  return (
    <div className="franja claro flex-1">
      {/* Para Google: precio y stock de cada opción. No se ve. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: enScript(datosDeProducto(opciones, baseDelSitio())) }}
      />
      <Ficha
        producto={producto}
        volver={{ texto: categoria.nombre, href: `/productos#${categoria.ancla}` }}
        beneficio={pct > 0 ? `${pct} % de descuento por transferencia` : null}
        guia={linkGuia(categoria.ancla)}
        retiro={{
          lugar: config.lugarRetiro,
          direccion: config.direccionRetiro,
          linkMapa: linkMaps(config.direccionRetiro, config.linkMapa),
        }}
        linkConsulta={linkWhatsApp(
          config.whatsappTienda,
          agotado ? textoConsultaStock(nombre) : textoConsultaProducto(nombre),
        )}
      />
    </div>
  );
}
