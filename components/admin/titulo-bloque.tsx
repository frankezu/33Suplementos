import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type TituloBloqueProps = {
  Icono: LucideIcon;
  /** Fondo y letra del cuadrado del ícono: cada bloque lleva el suyo. */
  color: string;
  id?: string;
  /** `h3` si está adentro de otra parte con título. */
  como?: "h2" | "h3";
  children: React.ReactNode;
};

/** El título de un bloque de un formulario, con un ícono para encontrarlo al bajar. */
export function TituloBloque({
  Icono,
  color,
  id,
  como: Titulo = "h2",
  children,
}: TituloBloqueProps) {
  return (
    <Titulo id={id} className="flex items-center gap-3 font-titulo text-xl font-bold">
      <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center", color)}>
        <Icono className="size-5" />
      </span>
      <span className="min-w-0 wrap-break-word">{children}</span>
    </Titulo>
  );
}
