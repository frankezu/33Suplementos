import Image from "next/image";
import type { TipoEnvase } from "@/lib/catalogo/envase";
import { cn } from "@/lib/utils";

type EnvaseProps = {
  tipo: TipoEnvase;
  /** Imagen de un envase en blanco, de public/envases. */
  src: string;
  /** Lo que dice la etiqueta. Sin nombre, queda en blanco. */
  nombre?: string;
  /** Más chico, abajo del nombre. */
  detalle?: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
  className?: string;
};

/**
 * Dónde está la etiqueta en cada imagen, y su ancho y la letra más grande que entra, en
 * porcentaje del ancho. Los más bajos se apoyan en el mismo piso que los altos.
 */
const ETIQUETA: Record<TipoEnvase, { lugar: string; ancho: number; letra: number }> = {
  frasco: { lugar: "top-[30%] h-[54%]", ancho: 84, letra: 16.8 },
  pote: { lugar: "top-[55%] h-[31%]", ancho: 84, letra: 15 },
  tarro: { lugar: "top-[61.5%] h-[25%]", ancho: 84, letra: 12.5 },
  doypack: { lugar: "top-[41%] h-[39%]", ancho: 64, letra: 12.8 },
};

/** Reemplaza a la foto cuando el producto todavía no tiene. */
export function Envase({ tipo, src, nombre, detalle, arriba, className }: EnvaseProps) {
  const { lugar, ancho, letra: maxima } = ETIQUETA[tipo];
  // La letra se achica para que entre la palabra más larga (cada letra mide unos 0,62 em).
  const masLarga = Math.max(...(nombre ?? "").split(/\s+/).map((palabra) => palabra.length));
  const letra = Math.min(maxima, ancho / (Math.max(masLarga, 1) * 0.62));
  return (
    <span aria-hidden className={cn("@container relative block aspect-[351/600]", className)}>
      <Image
        src={src}
        alt=""
        fill
        unoptimized
        loading={arriba ? "eager" : "lazy"}
        className="object-contain object-bottom"
      />
      <span
        style={{ fontSize: `${letra}cqw` }}
        className={`absolute inset-x-0 flex items-center justify-center text-center font-titulo leading-none font-bold text-fondo ${lugar}`}
      >
        <span style={{ maxWidth: `${ancho}cqw` }}>
          {nombre}
          {detalle && <span className="mt-[0.5em] block text-[0.8em] font-normal">{detalle}</span>}
        </span>
      </span>
    </span>
  );
}
