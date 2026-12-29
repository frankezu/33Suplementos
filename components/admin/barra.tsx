"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MarcaDeEspera, PESTANA_REPETIDA, useIr } from "@/components/admin/ir";
import { FOCO } from "@/components/layout/foco";
import { Wordmark } from "@/components/marca/wordmark";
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

const ACCION = cn(
  FOCO,
  "flex h-11 items-center px-2 whitespace-nowrap text-barra-suave hover:text-barra-texto focus-visible:ring-barra-suave",
);

export function Barra({ pestanas, salir }: BarraProps) {
  const actual = usePathname();
  const { destino: ruta, yendo, ir } = useIr(actual);

  return (
    <header className="sticky top-0 z-30 bg-barra">
      {yendo && <MarcaDeEspera />}
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-4">
        {/* Crece con la pantalla: así entra en un renglón con los dos links. */}
        <p className="mr-auto [--acento:var(--barra-acento)] [--texto:var(--barra-texto)]">
          <Wordmark
            className="gap-1.5 min-[360px]:gap-2"
            cubo="h-7 min-[360px]:h-9"
            palabra="h-[0.9375rem] min-[360px]:h-[clamp(1.125rem,13.8vw-2rem,1.53125rem)]"
          />
        </p>
        <Link href="/" className={ACCION}>
          Ver tienda
        </Link>
        <form action={salir}>
          <button type="submit" className={cn(ACCION, "-mr-2")}>
            Salir
          </button>
        </form>
      </div>
      <nav aria-label="Panel">
        <ul className="mx-auto flex max-w-3xl gap-7 px-4">
          {pestanas.map(({ texto, href, incluye = [] }) => {
            const marcada = ruta === href || incluye.some((otra) => ruta.startsWith(otra));
            return (
              <li key={href}>
                <Link
                  href={href}
                  onNavigate={(evento) => {
                    ir(href)(evento);
                    if (href === actual) window.dispatchEvent(new Event(PESTANA_REPETIDA));
                  }}
                  aria-current={marcada ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center border-y-3 border-transparent font-medium outline-none",
                    "focus-visible:ring-3 focus-visible:ring-barra-suave focus-visible:ring-inset",
                    marcada ? "border-b-barra-marca text-barra-texto" : "text-barra-suave hover:text-barra-texto",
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
