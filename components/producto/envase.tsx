import Image from "next/image";
import type { TipoEnvase } from "@/lib/catalogo/envase";
import { cn } from "@/lib/utils";

type EnvaseProps = {
  tipo: TipoEnvase;
  /** Imagen de un envase en blanco, de public/envases. */
  src: string;
  /** Lo que dice la etiqueta. */
  nombre: string;
  /** Más chico, abajo del nombre. */
  detalle?: string;
  className?: string;
};

/** Dónde está la etiqueta en cada imagen, y su ancho en porcentaje del envase. */
const ETIQUETA: Record<TipoEnvase, { lugar: string; ancho: number }> = {
  frasco: { lugar: "top-[30%] h-[54%]", ancho: 84 },
  doypack: { lugar: "top-[41%] h-[39%]", ancho: 64 },
};

/** Reemplaza a la foto cuando el producto todavía no tiene. */
export function Envase({ tipo, src, nombre, detalle, className }: EnvaseProps) {
  const { lugar, ancho } = ETIQUETA[tipo];
  // La letra se achica para que entre la palabra más larga (cada letra mide unos 0,62 em).
  const masLarga = Math.max(...nombre.split(/\s+/).map((palabra) => palabra.length));
  const letra = Math.min(ancho / 5, ancho / (masLarga * 0.62));
  return (
    <span aria-hidden className={cn("@container relative block aspect-[351/600]", className)}>
      <Image src={src} alt="" fill unoptimized className="object-contain object-bottom" />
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
