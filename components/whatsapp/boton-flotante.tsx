import { MessageCircle } from "lucide-react";

type BotonFlotanteProps = {
  href: string;
};

export function BotonFlotante({ href }: BotonFlotanteProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="fixed right-4 bottom-4 z-20 flex size-14 items-center justify-center rounded-full bg-whatsapp text-fondo shadow-base"
    >
      <MessageCircle aria-hidden className="size-7" />
    </a>
  );
}
