"use client";

import Link from "next/link";
import { TENUE } from "@/components/admin/clases";
import { ASPECTO_ESTADO } from "@/components/admin/estado";
import { useIr } from "@/components/admin/ir";
import type { EstadoPedido } from "@/lib/admin/estados";
import { cn } from "@/lib/utils";

type PestanasEstadoProps = {
  pestanas: {
    estado: EstadoPedido;
    href: string;
    texto: string;
    /** Cuántos hay, si importa verlo desde otra pestaña. */
    cuantos?: number;
  }[];
  /** La dirección de la que se está viendo. */
  actual: string;
  /** La lista de esa pestaña. */
  children: React.ReactNode;
};

/** Las cuatro a la vista: en un renglón o, si no entran, en dos. */
export function PestanasEstado({ pestanas, actual, children }: PestanasEstadoProps) {
  const { destino, yendo, ir } = useIr(actual);

  return (
    <>
      <nav aria-label="Estado de los pedidos">
        <ul className="grid grid-cols-2 justify-between gap-x-1.5 min-[380px]:flex min-[380px]:flex-wrap sm:justify-start sm:gap-x-7">
          {pestanas.map(({ estado, href, texto, cuantos }) => {
            const marcada = href === destino;
            const { claro, hondo } = ASPECTO_ESTADO[estado];
            return (
              <li key={estado}>
                <Link
                  href={href}
                  onNavigate={ir(href, { scroll: false })}
                  aria-current={marcada ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 w-fit items-center gap-1 border-y-2 border-transparent text-sm font-medium outline-none",
                    "focus-visible:ring-3 focus-visible:ring-texto-suave",
                    marcada ? "border-b-accion text-texto" : "text-texto-suave hover:text-texto",
                  )}
                >
                  {texto}
                  {!!cuantos && (
                    <span className={cn("px-1 font-bold tabular-nums", hondo, claro)}>
                      {cuantos}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div
        aria-busy={yendo}
        className={cn("flex flex-col gap-4", TENUE, yendo && "opacity-50 delay-150")}
      >
        {children}
      </div>
    </>
  );
}
