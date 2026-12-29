import { COLORES_WHATSAPP } from "@/components/layout/boton-link";
import { cn } from "@/lib/utils";
import { IconoWhatsApp } from "./icono";

type BotonFlotanteProps = {
  href: string;
  /** Solo en el celular: más chico, para tapar menos. */
  compacto?: boolean;
  /** Solo en el celular. Sale también del orden del teclado. */
  escondido?: boolean;
};

/** Va a 80 px del borde: Netlify muestra una insignia de 64 px en esa esquina. */
export function BotonFlotante({ href, compacto, escondido }: BotonFlotanteProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className={cn(
        "fixed right-4 bottom-20 z-20 flex size-14 items-center justify-center rounded-lg repisa-boton shadow-base outline-none focus-visible:ring-3 focus-visible:ring-tinta focus-visible:ring-offset-2 focus-visible:ring-offset-tiza",
        COLORES_WHATSAPP,
        compacto &&
          "max-lg:size-12 motion-safe:max-lg:transition-[opacity,visibility,translate] motion-safe:max-lg:duration-150",
        escondido && "max-lg:invisible max-lg:opacity-0",
      )}
    >
      <IconoWhatsApp className={cn("size-8", compacto && "max-lg:size-7")} />
    </a>
  );
}
