import Link from "next/link";
import { cn } from "@/lib/utils";

/** El botón principal de la tienda. También lo usan los que no son links. */
export const CLASES_BOTON =
  "flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-texto px-10 text-lg font-bold text-fondo shadow-boton outline-none hover:bg-texto/90 focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50 sm:w-fit";

type BotonLinkProps = { href: string; className?: string; children: React.ReactNode };

export function BotonLink({ href, className, children }: BotonLinkProps) {
  return (
    <Link href={href} className={cn(CLASES_BOTON, className)}>
      {children}
    </Link>
  );
}
