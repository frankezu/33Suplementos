import type { Metadata } from "next";
import { BotonLink, CLASES_WHATSAPP } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";
import { ListaMarcas } from "@/components/marca/lista-marcas";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import { getConfig } from "@/lib/catalogo";
import { MARCAS } from "@/lib/marcas";
import { linkWhatsApp, textoConsulta } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Sobre nosotros",
  description:
    "Somos de Allen y vendemos suplementos para los que entrenan todos los días y para los que recién arrancan.",
};
export const revalidate = 300;

export default async function SobreNosotros() {
  const config = await getConfig();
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
            <p className="text-lg text-pretty">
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
        <section className="papel px-5 py-7 shadow-panel sm:px-8 lg:py-8">
          <h2 className="font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca text-balance">
            Laburamos con las mejores marcas del mercado:
          </h2>
          <div className="mt-6">
            <ListaMarcas marcas={MARCAS} />
          </div>
          <p className="mt-7 text-lg text-pretty">
            <strong>Próximamente</strong>, más marcas y más productos para potenciar tu
            entrenamiento y tu recuperación.
          </p>
        </section>
      </div>
    </Pagina>
  );
}
