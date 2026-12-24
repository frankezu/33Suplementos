import Image from "next/image";
import { cn } from "@/lib/utils";

type EnvaseProps = {
  /** Lo que dice la etiqueta. Sin nombre, queda en blanco. */
  nombre?: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
  className?: string;
};

/** El mismo pote para todos los productos que todavía no tienen foto. */
export function Envase({ nombre, arriba, className }: EnvaseProps) {
  return (
    <span aria-hidden className={cn("@container relative block aspect-[351/435]", className)}>
      <Image
        src="/envases/pote-3.webp"
        alt=""
        fill
        unoptimized
        loading={arriba ? "eager" : "lazy"}
      />
      <span className="absolute inset-x-[8%] top-[38%] flex h-[44%] items-center justify-center text-center font-titulo text-[11cqw] leading-none font-bold wrap-anywhere text-fondo">
        {nombre}
      </span>
    </span>
  );
}
