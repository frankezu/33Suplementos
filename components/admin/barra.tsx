"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MarcaDeEspera, useIr } from "@/components/admin/ir";
import { FOCO } from "@/components/layout/foco";
import { cn } from "@/lib/utils";

export type Pestana = {
  texto: string;
  href: string;
  /** Otras rutas que también marcan la pestaña. */
  incluye?: string[];
};

type BarraProps = {
  pestanas: Pestana[];
  salir: () => Promise<void>;
};

const ACCION = `flex h-11 items-center px-2 text-texto-suave hover:text-texto ${FOCO}`;

export function Barra({ pestanas, salir }: BarraProps) {
  const { destino: ruta, yendo, ir } = useIr(usePathname());

  return (
    <header className="sticky top-0 z-30 bg-panel">
      {yendo && <MarcaDeEspera />}
      <div className="mx-auto flex h-14 max-w-2xl items-center gap-2 px-4">
        <p className="mr-auto font-titulo text-xl font-bold tracking-tight">Panel</p>
        <Link href="/" className={ACCION}>
          Ver tienda
        </Link>
        <form action={salir}>
          <button type="submit" className={`-mr-2 ${ACCION}`}>
            Salir
          </button>
        </form>
      </div>
      <nav aria-label="Panel" className="bg-estante">
        <ul className="mx-auto flex max-w-2xl gap-7 px-4">
          {pestanas.map(({ texto, href, incluye = [] }) => {
            const marcada = ruta === href || incluye.some((otra) => ruta.startsWith(otra));
            return (
              <li key={href}>
                <Link
                  href={href}
                  onNavigate={ir(href)}
                  aria-current={marcada ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center border-y-3 border-transparent font-medium outline-none",
                    "focus-visible:ring-3 focus-visible:ring-texto-suave focus-visible:ring-inset",
                    marcada ? "border-b-repisa-canto text-texto" : "text-texto-suave hover:text-texto",
                  )}
                >
                  {texto}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
