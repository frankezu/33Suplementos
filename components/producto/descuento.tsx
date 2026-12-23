import { cn } from "@/lib/utils";

/** Etiqueta roja con el porcentaje de la oferta. */
export function Descuento({ porcentaje, className }: { porcentaje: number; className?: string }) {
  return (
    <span
      className={cn(
        "bg-oferta px-2 py-1 font-titulo leading-none font-bold whitespace-nowrap text-texto",
        className,
      )}
    >
      <span aria-hidden>-{porcentaje} %</span>
      <span className="sr-only">{porcentaje} % de descuento</span>
    </span>
  );
}
