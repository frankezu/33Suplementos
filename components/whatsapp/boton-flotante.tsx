import { IconoWhatsApp } from "./icono";

type BotonFlotanteProps = {
  href: string;
};

/** Va a 80 px del borde: Netlify muestra una insignia de 64 px en esa esquina. */
export function BotonFlotante({ href }: BotonFlotanteProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="fixed right-4 bottom-20 z-20 flex size-14 items-center justify-center rounded-full bg-whatsapp text-texto shadow-base"
    >
      <IconoWhatsApp className="size-8" />
    </a>
  );
}
