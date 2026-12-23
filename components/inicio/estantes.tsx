import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

type Estante = {
  nombre: string;
  href: string;
  /** Un envase por variante, de public/envases. */
  envases: string[];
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
            <span aria-hidden className="flex items-end gap-1 px-3 lg:justify-center">
              {envases.map((src, i) => (
                <Image
                  key={i}
                  src={src}
                  alt=""
                  width={351}
                  height={600}
                  unoptimized
                  className="h-auto w-0 max-w-11 min-w-0 flex-1 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none lg:max-w-16"
                />
              ))}
            </span>
            <span className="flex min-h-16 items-center justify-between gap-4 border-t-[7px] border-repisa-canto bg-repisa px-4 font-titulo text-2xl font-bold tracking-tight shadow-repisa group-hover:bg-accion-fuerte">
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
