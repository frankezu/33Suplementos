import { cn } from "@/lib/utils";

/**
 * El logo: un cubo con un 3 en cada cara y la S en la tapa. Toma los colores de la superficie donde
 * va. Es decoración: el nombre completo va siempre aparte.
 */
export function Cubo({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="116 257 363 326" className={cn("block", className)}>
      <path
        className="fill-acento"
        d="M137.5 326.5L297.5 258.9L371.7 290.2L293.1 290.2L225.5 318.8C287.5 316.3 315.5 308.2 371.5 308.2L414.3 308.2L457.5 326.5L297.5 394.1L223.3 362.7L301.9 362.7L369.5 334.1C307.5 336.6 279.5 344.7 223.5 344.7L180.7 344.7Z"
      />
      <path
        className="fill-texto"
        d="M117 339.5L287.5 411.6L287.5 472.1L261.5 485.1L287.5 520.1L287.5 580.6L117 508.5L117 467.5L239 519.1L239 492.1L173 464.2L173 431.2L239 459.1L239 432.1L117 380.5ZM307.5 411.6L478 339.5L478 400L452 435L478 448L478 508.5L307.5 580.6L307.5 539.6L429.5 488L429.5 461L363.5 488.9L363.5 455.9L429.5 428L429.5 401L307.5 452.6Z"
      />
    </svg>
  );
}
