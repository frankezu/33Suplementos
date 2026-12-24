import Image from "next/image";
import { cn } from "@/lib/utils";

type FotoProps = {
  src: string;
  alt: string;
  sizes: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
  className?: string;
};

/** Foto común sobre un fondo claro (bg-nicho): su fondo blanco toma ese color. */
export function Foto({ src, alt, sizes, arriba, className }: FotoProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={arriba ? "eager" : "lazy"}
      className={cn("object-contain mix-blend-multiply", className)}
    />
  );
}
