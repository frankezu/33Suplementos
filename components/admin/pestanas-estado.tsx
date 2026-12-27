"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type PestanasEstadoProps = {
  pestanas: { href: string; texto: string; marcada: boolean }[];
};

/** Siempre en una fila: si no entra, se corre de costado, como las categorías de la tienda. */
export function PestanasEstado({ pestanas }: PestanasEstadoProps) {
  const lista = useRef<HTMLUListElement>(null);
  const marcada = pestanas.find((p) => p.marcada)?.href;

  useEffect(() => {
    const ul = lista.current!;
    const li = ul.querySelector("[aria-current]")?.parentElement;
    if (li) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2 });
  }, [marcada]);

  return (
    <nav aria-label="Estado de los pedidos">
      {/* Llega a los bordes de la pantalla, y la primera empieza alineada con el título. */}
      <ul
        ref={lista}
        className="relative -mx-4 flex overflow-x-auto px-4 text-sm [scrollbar-width:none]"
      >
        {pestanas.map(({ href, texto, marcada }) => (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={marcada ? "page" : undefined}
              className={cn(
                "flex h-11 items-center rounded-lg px-2 font-medium whitespace-nowrap outline-none",
                // Hacia adentro: la fila que se corre recorta lo que sobresale.
                "focus-visible:ring-3 focus-visible:ring-texto-suave focus-visible:ring-inset",
                marcada ? "bg-panel text-texto" : "text-texto-suave hover:text-texto",
              )}
            >
              {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
