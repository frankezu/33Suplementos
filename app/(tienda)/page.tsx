import Link from "next/link";
import { Pasos } from "@/components/ayuda/pasos";
import { Portada } from "@/components/inicio/portada";
import { PASOS } from "@/lib/ayuda";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { ofertas } from "@/lib/catalogo/ofertas";
import { ListaVariantes } from "./lista-variantes";

export const revalidate = 300;

export default async function Inicio() {
  const [variantes, { descuentoTransferencia }] = await Promise.all([getCatalogo(), getConfig()]);
  const enOferta = ofertas(variantes, 4);

  return (
    <>
      <Portada
        titulo="Las mejores marcas del país, en Allen"
        texto="Comprá hoy y retirá mañana mismo, así de sencillo."
        beneficio={
          descuentoTransferencia > 0
            ? `${descuentoTransferencia} % de descuento por transferencia`
            : null
        }
        boton={{ texto: "Ver productos", href: "/productos" }}
      />
      {enOferta.length > 0 && (
        <section className="pt-12">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="font-titulo text-2xl font-bold">Ofertas</h2>
            <Link
              href="/productos"
              className="flex h-11 items-center text-sm text-texto-suave underline hover:text-texto"
            >
              Ver todo
            </Link>
          </div>
          <ListaVariantes variantes={enOferta} />
        </section>
      )}
      <section className="pt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
          <h2 className="font-titulo text-2xl font-bold">Cómo comprar</h2>
          <Link
            href="/preguntas-frecuentes"
            className="flex h-11 items-center text-sm text-texto-suave underline hover:text-texto"
          >
            Preguntas frecuentes
          </Link>
        </div>
        <Pasos pasos={PASOS} />
      </section>
    </>
  );
}
