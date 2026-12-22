import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogo } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Sobre nosotros" };
export const revalidate = 300;

export default async function SobreNosotros() {
  const marcas = [...new Set((await getCatalogo()).map((v) => v.marca))];
  return (
    <div className="flex max-w-3xl flex-col gap-6 text-lg">
      <h1 className="font-titulo text-3xl font-bold">Sobre nosotros</h1>
      <p className="font-titulo text-2xl leading-snug text-balance sm:text-3xl">
        Somos de Allen y vendemos suplementos para los que entrenan todos los días y para los que
        recién arrancan.
      </p>
      {marcas.length > 0 && (
        <p className="text-texto/80">
          Laburamos con marcas que ya conocés:{" "}
          {new Intl.ListFormat("es-AR").format(marcas)}.
        </p>
      )}
      <p className="text-texto/80">
        ¿No sabés cuál llevar? Mandanos un WhatsApp y te damos una mano, sin vueltas.
      </p>
      <Link
        href="/productos"
        className="flex h-14 w-full items-center justify-center rounded-lg bg-accion px-10 font-bold text-texto outline-none hover:bg-accion/90 focus-visible:ring-3 focus-visible:ring-texto-suave sm:w-fit"
      >
        Ver productos
      </Link>
    </div>
  );
}
