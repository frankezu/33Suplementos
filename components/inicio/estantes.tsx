import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { TipoEnvase } from "@/lib/catalogo/envase";

type Estante = {
  nombre: string;
  href: string;
  /** Un envase por variante, de public/envases. */
  envases: { tipo: TipoEnvase; src: string; ancho: number; alto: number }[];
};

/** Ancho máximo de cada envase. Con el alto propio, cada categoría tiene su silueta. */
const ANCHO: Record<TipoEnvase, string> = {
  frasco: "max-w-11 lg:max-w-16",
  tarro: "max-w-11 lg:max-w-20",
  pote: "max-w-10 lg:max-w-14",
  doypack: "max-w-10 lg:max-w-15",
};

/** Un estante por categoría, más ancho cuantos más productos tiene. */
export function Estantes({ estantes }: { estantes: Estante[] }) {
  return (
    <ul className="flex flex-wrap gap-y-10 lg:gap-x-1">
      {estantes.map(({ nombre, href, envases }) => (
        <li
          key={href}
          style={{ flexGrow: envases.length }}
          className="w-full lg:w-auto lg:min-w-64 lg:basis-0"
        >
          <Link
            href={href}
            className="group flex h-full flex-col justify-end outline-none focus-visible:ring-3 focus-visible:ring-texto-suave"
          >
            <span aria-hidden className="relative z-10 flex items-end gap-1 px-3 lg:apoyo lg:justify-center">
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
            <span className="flex min-h-16 items-center justify-between gap-4 border-t-[7px] border-repisa-canto bg-repisa frente px-4 font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca text-tiza shadow-repisa group-hover:bg-accion-fuerte">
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
