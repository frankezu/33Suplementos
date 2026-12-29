import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { TipoEnvase } from "@/lib/catalogo/envase";

type Estante = {
  nombre: string;
  href: string;
  /** Un envase por variante, de public/envases. */
  envases: { tipo: TipoEnvase; src: string; ancho: number; alto: number }[];
};

/** Ancho máximo de cada envase. Con el alto propio, cada categoría tiene su silueta. */
const ANCHO: Record<TipoEnvase, string> = {
  frasco: "max-w-11 sm:max-w-16",
  tarro: "max-w-14 sm:max-w-18 lg:max-w-20",
  pote: "max-w-13 sm:max-w-15 lg:max-w-14",
  doypack: "max-w-13 sm:max-w-16 lg:max-w-15",
};

/**
 * Un estante por categoría. En la computadora van unidos, como una góndola: cada uno es más ancho
 * cuantos más productos tiene, y la tapa se angosta solo en las dos puntas.
 */
export function Estantes({ estantes }: { estantes: Estante[] }) {
  return (
    <ul className="relative isolate flex flex-wrap gap-y-10 lg:after:absolute lg:after:inset-x-0 lg:after:bottom-0 lg:after:-z-10 lg:after:h-16 lg:after:shadow-repisa">
      {estantes.map(({ nombre, href, envases }) => (
        <li
          key={href}
          style={{ flexGrow: envases.length, "--envases": envases.length } as CSSProperties}
          className="w-full lg:w-auto lg:min-w-64 lg:basis-0 lg:not-first:[--punta-izq:0px] lg:not-last:[--punta-der:0px]"
        >
          <Link
            href={href}
            className="group flex h-full flex-col justify-end outline-none"
          >
            <span aria-hidden className="relative z-10 flex items-end justify-center gap-1 px-3">
              {envases.map(({ tipo, src, ancho, alto }, i) => (
                <Image
                  key={i}
                  src={src}
                  alt=""
                  width={ancho}
                  height={alto}
                  unoptimized
                  className={`h-auto w-0 min-w-0 flex-1 drop-shadow-envase transition-transform duration-300 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none ${ANCHO[tipo]}`}
                />
              ))}
            </span>
            <span className="flex min-h-13 items-center justify-between gap-4 bg-repisa caja-estante px-4 font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca text-tiza outline-tiza group-hover:bg-accion-fuerte group-focus-visible:outline-3 group-focus-visible:-outline-offset-6 lg:min-h-16">
              {nombre}
              <ArrowRight
                aria-hidden
                className="shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
              />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
