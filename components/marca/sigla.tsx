import { cn } from "@/lib/utils";

type SiglaProps = {
  /** Tamaño, lugar y color del "33". */
  className?: string;
  /** Color de la "S". */
  classNameS?: string;
};

/**
 * La sigla 33S como dibujo grande: "33" en negrita y muy junto, "S" fina que se apoya en el
 * último 3. Es decoración: el nombre completo va siempre aparte.
 */
export function Sigla({ className, classNameS = "text-texto-suave" }: SiglaProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none font-titulo font-bold tracking-[-0.09em] whitespace-nowrap select-none",
        className,
        // Va al final: cn() descarta la altura de línea si después viene un tamaño de letra.
        "leading-[0.72]",
      )}
    >
      33<span className={cn("ml-[0.05em] font-light", classNameS)}>S</span>
    </span>
  );
}
