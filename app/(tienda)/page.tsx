import Link from "next/link";
import { Portada } from "@/components/inicio/portada";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { ofertas } from "@/lib/catalogo/ofertas";
import { ListaVariantes } from "./lista-variantes";

export const revalidate = 300;

export default async function Inicio() {
  const [variantes, { descuentoTransferencia }] = await Promise.all([getCatalogo(), getConfig()]);
  const enOferta = ofertas(variantes, 4);
  const descuento = descuentoTransferencia > 0 ? ` con ${descuentoTransferencia} % de descuento` : "";

  return (
    <>
      <Portada
        titulo="Suplementos para tu entrenamiento"
        texto={`Pagá por transferencia${descuento} y retirá en el gimnasio.`}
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
    </>
  );
}
