"use client";

import { useEffect, useRef, useState } from "react";
import { fotoALaVista } from "@/lib/galeria";
import { cn } from "@/lib/utils";
import { Foto } from "./foto";
import { Miniatura } from "./miniatura";

type GaleriaProps = {
  /** Dos o más. */
  fotos: string[];
  /** La opción elegida: al cambiar, vuelve a la primera foto, que es la suya. */
  opcionId: number;
  /** De qué producto son, para lectores de pantalla. */
  nombre: string;
};

/**
 * Varias fotos paradas en la misma repisa. Se pasan con el dedo, con las flechas del teclado o, en
 * la computadora, con las miniaturas. El recuadro mide siempre lo mismo.
 */
export function Galeria({ fotos, opcionId, nombre }: GaleriaProps) {
  const tira = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);

  useEffect(() => {
    // Sin deslizarse: el estado se corrige solo, con el `scroll` que dispara.
    tira.current?.scrollTo({ left: 0, behavior: "instant" });
  }, [opcionId]);

  function ir(lugar: number) {
    // Sin `behavior`: que se deslice o no lo decide el CSS, según "menos movimiento".
    tira.current?.scrollTo({ left: lugar * tira.current.clientWidth });
  }

  return (
    <div>
      <div className="papel border-b-[14px] border-repisa shadow-panel">
        <div
          ref={tira}
          role="group"
          aria-label={`Fotos de ${nombre}`}
          tabIndex={0}
          onScroll={({ currentTarget: { scrollLeft, clientWidth } }) =>
            setActual(fotoALaVista(scrollLeft, clientWidth, fotos.length))
          }
          className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [scrollbar-width:none] focus-visible:ring-3 focus-visible:ring-texto-suave motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden"
        >
          {fotos.map((foto, i) => (
            // Por lugar y no por dirección: al cambiar de sabor queda la anterior hasta que carga.
            <div key={i} className="relative h-full w-full shrink-0 snap-center snap-always">
              <Foto
                src={foto}
                alt={`${nombre}, foto ${i + 1} de ${fotos.length}`}
                sizes="(min-width: 1024px) 528px, 100vw"
                arriba={i === 0}
                className="p-3 lg:p-4"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Solo muestran que hay más y cuál se ve: se pasa deslizando. */}
      <div aria-hidden className="mt-1.5 flex h-9 items-center justify-center gap-4 lg:hidden">
        {fotos.map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-2 rounded-full",
              i === actual ? "w-6 bg-accion" : "w-2 bg-texto-suave/40",
            )}
          />
        ))}
      </div>

      <div className="mt-4 hidden gap-3 lg:flex">
        {fotos.map((foto, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
            aria-current={i === actual || undefined}
            onClick={() => ir(i)}
            className={cn(
              "papel max-w-21 min-w-0 flex-1 cursor-pointer border-b-[6px] outline-none focus-visible:ring-3 focus-visible:ring-texto-suave",
              i === actual ? "border-repisa" : "border-texto-suave/25 hover:border-texto-suave/60",
            )}
          >
            <Miniatura foto={foto} className="bg-transparent" />
          </button>
        ))}
      </div>
    </div>
  );
}
