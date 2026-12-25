import Image from "next/image";
import { cn } from "@/lib/utils";

type EnvaseProps = {
  /** Lo que dice la etiqueta. Sin nombre, queda en blanco. */
  nombre?: string;
  /** Va arriba del nombre. */
  marca?: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
  className?: string;
};

/** El mismo pote para todos los productos que todavía no tienen foto. */
export function Envase({ nombre, marca, arriba, className }: EnvaseProps) {
  return (
    <span aria-hidden className={cn("@container relative block aspect-[351/435]", className)}>
      <Image
        src="/envases/pote-3.webp"
        alt=""
        fill
        unoptimized
        loading={arriba ? "eager" : "lazy"}
      />
      <span className="absolute inset-x-[8%] top-[38%] flex h-[44%] flex-col items-center justify-center gap-[2cqw] text-center font-titulo leading-[1.15] wrap-anywhere text-fondo">
        {marca && <span className="line-clamp-1 text-[9cqw] font-medium">{marca}</span>}
        <span className="line-clamp-3 text-[11cqw] font-bold">{nombre}</span>
      </span>
    </span>
  );
}
