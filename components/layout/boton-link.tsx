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

/** El botón de cada paso para comprar. Cambia de color: se nota que el anterior terminó y falta otro. */
export const CLASES_PASO = {
  enviar: CLASES_CUBO,
  verificar: cn(CLASES_CUBO, "bg-texto-suave hover:bg-texto-suave/90"),
  // El verde con la tapa violeta desentona.
  confirmar: cn(
    CLASES_CUBO,
    "bg-confirmar text-tinta [--acento:var(--whatsapp-canto)] hover:bg-confirmar/90",
  ),
};

/** Lo que no se puede deshacer, como cancelar un pedido. */
export const CLASES_PELIGRO = cn(
  CLASES_REPISA,
  "frente bg-cancelado text-tiza [--canto:color-mix(in_oklab,var(--cancelado)_50%,white)] hover:bg-cancelado/90",
);

/** Lo secundario, al lado de una repisa: mide lo mismo. */
export const CLASES_CONTORNO =
  "contorno-boton letra-boton flex min-h-14 w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-[clamp(0.9375rem,4.6vw,1.0625rem)] leading-tight outline-none hover:[--contorno:var(--texto)] focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50 sm:w-fit sm:px-8 [&_svg]:size-5 [&_svg]:shrink-0";

type BotonLinkProps = { href: string; className?: string; children: React.ReactNode };

export function BotonLink({ href, className, children }: BotonLinkProps) {
  return (
    <Link href={href} className={cn(CLASES_CUBO, className)}>
      {children}
      <ArrowRight aria-hidden className="size-5.5 shrink-0 text-accion" strokeWidth={2.5} />
    </Link>
  );
}
