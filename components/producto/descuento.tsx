import { cn } from "@/lib/utils";

type DescuentoProps = {
  porcentaje: number;
  /** No todas las opciones lo tienen: es el mayor. */
  hasta?: boolean;
  className?: string;
};

/** Etiqueta roja con el porcentaje de la oferta. */
export function Descuento({ porcentaje, hasta, className }: DescuentoProps) {
  return (
    <span
      className={cn(
        "bg-oferta px-2 py-1 font-titulo leading-none font-bold whitespace-nowrap text-texto",
        className,
      )}
    >
      <span aria-hidden>
        {hasta && "Hasta "}-{porcentaje} %
      </span>
      <span className="sr-only">
        {hasta && "Hasta "}
        {porcentaje} % de descuento
      </span>
    </span>
  );
}
