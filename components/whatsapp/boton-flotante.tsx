import { COLORES_WHATSAPP } from "@/components/layout/boton-link";
import { cn } from "@/lib/utils";
import { IconoWhatsApp } from "./icono";

type BotonFlotanteProps = {
  href: string;
  /** Solo en el celular. Sale también del orden del teclado. */
  escondido: boolean;
};

/**
 * Va encima de la insignia de Netlify, que ocupa 64 px de alto en esa esquina. En el celular es más
 * chico, para no molestar al pulgar.
 */
export function BotonFlotante({ href, escondido }: BotonFlotanteProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className={cn(
        "fixed right-4 bottom-18 z-20 flex size-11 items-center justify-center rounded-lg repisa-boton shadow-base outline-none focus-visible:ring-3 focus-visible:ring-tinta focus-visible:ring-offset-2 focus-visible:ring-offset-tiza motion-safe:max-lg:transition-[opacity,visibility,translate] motion-safe:max-lg:duration-150 lg:bottom-20 lg:size-14",
        COLORES_WHATSAPP,
        escondido && "max-lg:invisible max-lg:opacity-0",
      )}
    >
      <IconoWhatsApp className="size-6 lg:size-8" />
    </a>
  );
}
