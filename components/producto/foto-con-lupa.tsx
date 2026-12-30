"use client";

import { useState, type PointerEvent } from "react";
import { puntoDeLupa } from "@/lib/galeria";
import { cn } from "@/lib/utils";
import { Foto } from "./foto";

type FotoConLupaProps = {
  src: string;
  alt: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
};

/**
 * La foto grande de la página del producto. Con el mouse encima se ve al doble y sigue al cursor.
 * Con el dedo no hace nada: ahí ya se agranda con dos dedos, y tiene que poder deslizarse.
 */
export function FotoConLupa({ src, alt, arriba }: FotoConLupaProps) {
  const [cerca, setCerca] = useState(false);
  // Una vez pedida, la foto de más resolución queda: volver a la chica podría parpadear.
  const [nitida, setNitida] = useState(false);

  function mirar({ pointerType, clientX, clientY, currentTarget }: PointerEvent<HTMLDivElement>) {
    if (pointerType !== "mouse") return;
    // Directo en el elemento: con cada movimiento del mouse, no se redibuja nada.
    const punto = puntoDeLupa(clientX, clientY, currentTarget.getBoundingClientRect());
    currentTarget.style.setProperty("--lupa", punto);
    setCerca(true);
    setNitida(true);
  }

  return (
    <div
      onPointerEnter={mirar}
      onPointerMove={mirar}
      onPointerLeave={() => setCerca(false)}
      className="absolute inset-0 cursor-zoom-in overflow-hidden"
    >
      <Foto
        src={src}
        alt={alt}
        sizes={nitida ? "(min-width: 1024px) 1024px, 200vw" : "(min-width: 1024px) 528px, 100vw"}
        arriba={arriba}
        className={cn(
          "origin-[var(--lupa)] p-3 motion-safe:transition-[scale] motion-safe:duration-200 lg:p-4",
          cerca && "scale-200",
        )}
      />
    </div>
  );
}
