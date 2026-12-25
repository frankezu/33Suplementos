import { cn } from "@/lib/utils";
import { Pote } from "./pote";

type WordmarkProps = {
  className?: string;
};

/** Nombre de la marca: el pote hace de "33" y le sigue "Suplementos", en el color suave. */
export function Wordmark({ className }: WordmarkProps) {
  return (
    <span
      className={cn(
        "font-titulo tracking-tight whitespace-nowrap text-texto-suave drop-shadow-nombre",
        className,
      )}
    >
      <span className="sr-only">33 </span>
      {/* El 33 queda a la altura de la mayúscula y apoyado en la misma línea. */}
      <Pote className="mr-[0.15em] inline-block h-[1.212em] w-auto align-[-0.15em]" />
      Suplementos
    </span>
  );
}
