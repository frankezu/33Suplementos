import type { Metadata } from "next";
import { BotonLink } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";
import { getCatalogo } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Sobre nosotros" };
export const revalidate = 300;

export default async function SobreNosotros() {
  const marcas = [...new Set((await getCatalogo()).map((v) => v.marca))];
  return (
    <Pagina titulo={{ fuerte: "Sobre", fino: "nosotros" }}>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col gap-7 lg:justify-between">
          <p className="font-titulo text-2xl leading-snug tracking-tight text-pretty sm:text-3xl">
            Somos de Allen y vendemos suplementos para los que entrenan todos los días y para los
            que recién arrancan.
          </p>
          <p className="text-lg">
            ¿No sabés cuál llevar? Mandanos un WhatsApp y te damos una mano, sin vueltas.
          </p>
          <BotonLink href="/productos">Ver productos</BotonLink>
        </div>
        {marcas.length > 0 && (
          <section className="papel px-5 py-7 shadow-panel sm:px-8 lg:py-8">
            <h2 className="text-lg">Laburamos con marcas que ya conocés:</h2>
            <ul className="mt-5 font-titulo text-2xl font-bold tracking-tight sm:text-3xl">
              {marcas.map((marca) => (
                <li key={marca} className="border-t-2 border-current py-3 last:pb-0">
                  {marca}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Pagina>
  );
}
