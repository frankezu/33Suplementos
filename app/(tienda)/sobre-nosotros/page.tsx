import type { Metadata } from "next";
import { BotonLink, CLASES_WHATSAPP } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { linkWhatsApp, textoConsulta } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Sobre nosotros" };
export const revalidate = 300;

export default async function SobreNosotros() {
  const [variantes, config] = await Promise.all([getCatalogo(), getConfig()]);
  const marcas = [...new Set(variantes.map((v) => v.marca))];
  const linkConsulta = linkWhatsApp(config.whatsappTienda, textoConsulta());
  return (
    <Pagina titulo={{ fuerte: "Sobre", fino: "nosotros" }}>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col gap-7 lg:justify-between">
          <p className="font-titulo text-2xl leading-snug tracking-tight text-pretty sm:text-3xl">
            Somos de Allen y vendemos suplementos para los que entrenan todos los días y para los
            que recién arrancan.
          </p>
          {linkConsulta && (
            <p className="text-lg">
              ¿No sabés cuál llevar? Mandanos un WhatsApp y te damos una mano, sin vueltas.
            </p>
          )}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
            <BotonLink href="/productos">Ir a comprar</BotonLink>
            {linkConsulta && (
              <a
                href={linkConsulta}
                target="_blank"
                rel="noopener noreferrer"
                className={CLASES_WHATSAPP}
              >
                <IconoWhatsApp /> Escribinos
              </a>
            )}
          </div>
        </div>
        {marcas.length > 0 && (
          <section className="papel px-5 py-7 shadow-panel sm:px-8 lg:py-8">
            <h2 className="font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca text-balance">
              Laburamos con las mejores marcas del mercado:
            </h2>
            <ul className="mt-5 flex flex-col gap-4 font-titulo text-2xl font-bold tracking-tight sm:text-3xl">
              {marcas.map((marca) => (
                <li key={marca}>{marca}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Pagina>
  );
}
