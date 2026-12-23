import { cn } from "@/lib/utils";

type WordmarkProps = {
  className?: string;
};

/** Nombre de la marca como texto: "33" en negrita y "Suplementos" más fino, en el color suave. */
export function Wordmark({ className }: WordmarkProps) {
  return (
    <span className={cn("font-titulo font-bold tracking-tight drop-shadow-nombre", className)}>
      <span className="text-texto">33</span>{" "}
      <span className="font-normal text-texto-suave">Suplementos</span>
    </span>
  );
}
