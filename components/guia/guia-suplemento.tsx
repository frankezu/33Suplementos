import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Preguntas } from "@/components/ayuda/preguntas";
import { type Enlaces, Texto } from "@/components/ayuda/texto";
import { BotonLink } from "@/components/layout/boton-link";
import { TituloSeccion } from "@/components/layout/titulo-seccion";
import type { Estudio, Guia } from "@/lib/guia";

type GuiaSuplementoProps = {
  guia: Guia;
  estudios: Estudio[];
  /** Todas las guías, para pasar de una a otra. */
  guias: { nombre: string; href: string; actual: boolean }[];
  /** A los productos de la categoría. */
  hrefProductos: string;
  leyenda: string;
  enlaces: Enlaces;
};

function Lista({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-2.5 pl-[1.1em] marker:text-texto-suave">
      {items.map((item) => (
        <li key={item} className="text-pretty">
          <Texto>{item}</Texto>
        </li>
      ))}
    </ul>
  );
}

export function GuiaSuplemento(props: GuiaSuplementoProps) {
  const { guia, estudios, guias, hrefProductos, leyenda, enlaces } = props;
  const textoComprar = `Comprar ${guia.nombre.toLowerCase()}`;
  return (
    <div className="flex flex-col gap-14 lg:gap-16">
      <div className="flex flex-col gap-8 lg:gap-10">
        <nav aria-label="Guías" className="flex flex-wrap gap-2.5">
          {guias.map(({ nombre, href, actual }) => (
            <Link
              key={href}
              href={href}
              // Se queda a la misma altura: subir de golpe corría los botones bajo el dedo.
              scroll={false}
              aria-current={actual ? "page" : undefined}
              className="contorno-boton letra-boton flex h-11 items-center rounded-lg px-3.5 text-[0.8125rem] outline-none hover:[--contorno:var(--texto)] focus-visible:ring-3 focus-visible:ring-texto-suave aria-[current=page]:border-accion aria-[current=page]:border-t-repisa-canto aria-[current=page]:bg-accion aria-[current=page]:text-tiza sm:px-4 sm:text-[0.9375rem]"
            >
              {nombre}
            </Link>
          ))}
        </nav>
        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
          <div className="flex flex-col items-start gap-5">
            <p className="font-titulo text-2xl leading-snug tracking-tight text-pretty sm:text-3xl">
              <Texto>{guia.queEs[0]}</Texto>
            </p>
            {guia.queEs.slice(1).map((parrafo) => (
              <p key={parrafo} className="max-w-[60ch] text-lg text-pretty">
                <Texto enlaces={enlaces}>{parrafo}</Texto>
              </p>
            ))}
            <BotonLink href={hrefProductos} className="mt-3">
              {textoComprar}
            </BotonLink>
          </div>
          <section className="flex flex-col gap-4 self-start placa px-5 py-6 shadow-panel sm:px-8 sm:py-8">
            <h2 className="font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca">
              Cómo se toma
            </h2>
            <Lista items={guia.comoSeToma} />
          </section>
        </div>
      </div>

      <section className="flex flex-col gap-5 lg:gap-6">
        <TituloSeccion fuerte="Beneficios" chico />
        <ul className="grid papel py-3 shadow-panel lg:grid-cols-3 lg:py-4">
          {guia.beneficios.map(({ titulo, texto, estudio }) => (
            <li
              key={titulo}
              className="flex flex-col px-5 pt-3 pb-1 sm:px-8 lg:pt-4"
            >
              <h3 className="font-marca text-[1rem] leading-tight font-bold tracking-marca text-balance sm:text-[1.2rem]">
                {titulo}
              </h3>
              <p className="mt-3 mb-2 text-pretty">
                <Texto>{texto}</Texto>
              </p>
              <a
                href={estudio.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto flex min-h-11 w-fit items-center gap-1 rounded-lg py-1 text-sm font-medium text-texto-suave underline underline-offset-4 outline-none hover:text-texto focus-visible:ring-3 focus-visible:ring-accion"
              >
                <span className="sr-only">Estudio:</span> {estudio.revista}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-5 lg:gap-6">
        <TituloSeccion fuerte="Dudas" fino="comunes" chico />
        <Preguntas preguntas={guia.dudas} enlaces={enlaces} />
        <BotonLink href={hrefProductos} className="mt-3 sm:self-start">
          {textoComprar}
        </BotonLink>
      </section>

      <section className="flex flex-col gap-5 lg:gap-6">
        <TituloSeccion fuerte="A tener" fino="en cuenta" chico />
        <Lista items={guia.aTenerEnCuenta} />
      </section>

      <section className="flex flex-col gap-5 lg:gap-6">
        <TituloSeccion fuerte="Estudios" chico />
        <ul className="flex flex-col gap-2">
          {estudios.map(({ revista, que, url }) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group block w-fit rounded-lg py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-texto-suave"
              >
                <span className="font-medium underline-offset-4 group-hover:underline">{que}</span>
                <ArrowUpRight aria-hidden className="ml-1 inline size-4 text-texto-suave" />
                <span className="mt-0.5 block text-sm text-texto-suave">{revista}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="max-w-[75ch] text-sm text-pretty text-texto-suave">
          Están en inglés. Varios de sus autores declararon vínculos con empresas del rubro: el
          detalle está en cada publicación.
        </p>
      </section>

      <div className="flex flex-col gap-2">
        <p className="font-bold">{leyenda}</p>
        <p className="max-w-[75ch] text-sm text-pretty text-texto-suave">
          Esta página es información general y no reemplaza una consulta. No usar en embarazo,
          lactancia ni en niños.
        </p>
      </div>
    </div>
  );
}
