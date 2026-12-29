import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const BASE =
  "flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-texto px-10 text-lg font-bold text-fondo outline-none hover:bg-texto/90 focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50 sm:w-fit";

/** Botón grande que no es para comprar, como el del mapa. */
export const CLASES_REPISA = cn(
  BASE,
  "repisa-boton letra-boton h-auto min-h-14 px-3 py-2 text-center text-[clamp(0.9375rem,4.6vw,1.0625rem)] leading-tight shadow-boton sm:px-8 [&_svg]:size-5 [&_svg]:shrink-0",
);

/** El verde de WhatsApp, con su canto. */
export const COLORES_WHATSAPP =
  "frente bg-whatsapp text-tinta [--canto:var(--whatsapp-canto)] hover:bg-whatsapp/90";

export const CLASES_WHATSAPP = cn(CLASES_REPISA, COLORES_WHATSAPP);

/** Para un texto largo, como "Escribinos por WhatsApp": más chico, así entra en el celular. El
    interlineado va después de la medida: si no, `cn` lo borra. */
export const CLASES_WHATSAPP_LARGO = cn(
  CLASES_WHATSAPP,
  "text-[clamp(0.8125rem,3.9vw,1.0625rem)] leading-tight",
);

/** El botón principal de la tienda. También lo usan los que no son links. */
export const CLASES_CUBO = cn(
  BASE,
  "cubo-boton letra-boton h-[4.3125rem] px-4 text-[clamp(0.9375rem,4.6vw,1.0625rem)] sm:px-8",
);

type BotonLinkProps = { href: string; className?: string; children: React.ReactNode };

export function BotonLink({ href, className, children }: BotonLinkProps) {
  return (
    <Link href={href} className={cn(CLASES_CUBO, className)}>
      {children}
      <ArrowRight aria-hidden className="size-5.5 shrink-0 text-accion" strokeWidth={2.5} />
    </Link>
  );
}
