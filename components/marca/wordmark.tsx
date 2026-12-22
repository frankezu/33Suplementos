import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
};

/** Nombre de la marca como texto: "33" en el color de texto y "Suplementos" en el suave. */
export function Wordmark({ className }: WordmarkProps) {
  return (
    <span className={cn("font-titulo font-bold tracking-tight", className)}>
      <span className="text-texto">33</span>{" "}
      <span className="text-texto-suave">Suplementos</span>
    </span>
  );
}
