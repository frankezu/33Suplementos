import Image from "next/image";
import { cn } from "@/lib/utils";

type FotoProps = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
};

/** Foto común sobre un fondo claro (bg-nicho): su fondo blanco toma ese color. */
export function Foto({ src, alt, sizes, className }: FotoProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={cn("object-contain mix-blend-multiply", className)}
    />
  );
}
