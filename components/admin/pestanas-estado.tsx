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

/** Las cuatro a la vista. Si la letra del teléfono es muy grande, bajan de renglón. */
export function PestanasEstado({ pestanas, actual, children }: PestanasEstadoProps) {
  const { destino, yendo, ir } = useIr(actual);

  return (
    <>
      <nav aria-label="Estado de los pedidos">
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(4.2rem,1fr))] gap-1.5">
          {pestanas.map(({ estado, href, texto, cuantos }) => {
            const marcada = href === destino;
            const { Icono, lleno, claro } = ASPECTO_ESTADO[estado];
            return (
              <li key={estado}>
                <Link
                  href={href}
                  onNavigate={ir(href, { scroll: false })}
                  aria-current={marcada ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 text-xs outline-none sm:text-sm",
                    "focus-visible:ring-3 focus-visible:ring-texto-suave",
                    marcada ? cn("font-bold", lleno) : "bg-estante font-medium hover:bg-panel",
                  )}
                >
                  <span className="flex items-center gap-1.5 text-base leading-none font-bold">
                    <Icono
                      aria-hidden
                      className={cn("size-5", !marcada && claro)}
                      strokeWidth={2.5}
                    />
                    {!!cuantos && <span className={marcada ? undefined : claro}>{cuantos}</span>}
                  </span>{" "}
                  {texto}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* El alto mínimo deja lugar para bajar aunque la lista sea corta: si no, al pasar a una así las
        pestañas se correrían bajo el dedo. */}
      <div
        aria-busy={yendo}
        className={cn(
          "flex min-h-[calc(100dvh-16rem)] flex-col gap-4",
          TENUE,
          yendo && "opacity-50 delay-150",
        )}
      >
        {children}
      </div>
    </>
  );
}
