import Link from "next/link";
import { ASPECTO_ESTADO } from "@/components/admin/estado";
import type { EstadoPedido } from "@/lib/admin/estados";
import { cn } from "@/lib/utils";

type PestanasEstadoProps = {
  pestanas: {
    estado: EstadoPedido;
    href: string;
    texto: string;
    /** Cuántos hay, si importa verlo desde otra pestaña. */
    cuantos?: number;
    marcada: boolean;
  }[];
};

/** Las cuatro a la vista. Si la letra del teléfono es muy grande, bajan de renglón. */
export function PestanasEstado({ pestanas }: PestanasEstadoProps) {
  return (
    <nav aria-label="Estado de los pedidos">
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(4.2rem,1fr))] gap-1.5">
        {pestanas.map(({ estado, href, texto, cuantos, marcada }) => {
          const { Icono, lleno, claro } = ASPECTO_ESTADO[estado];
          return (
            <li key={estado}>
              <Link
                href={href}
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
  );
}
