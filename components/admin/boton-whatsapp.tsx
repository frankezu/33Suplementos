import { BOTON_LIVIANO } from "@/components/admin/clases";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import { cn } from "@/lib/utils";

type BotonWhatsAppProps = {
  href: string;
  /** Comparte el renglón con otro botón: en un teléfono angosto queda solo el logo. */
  acompanado?: boolean;
};

/** Solo el logo va en verde: el botón verde entero es "Marcar pagado". */
export function BotonWhatsApp({ href, acompanado }: BotonWhatsAppProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      // Corrido lo que mide su margen de adentro: el logo queda alineado con los textos.
      className={cn(BOTON_LIVIANO, "-ml-2", acompanado && "max-[359px]:-ml-3 max-[359px]:min-w-11")}
    >
      <IconoWhatsApp className="text-whatsapp" />
      <span className={cn(acompanado && "max-[359px]:sr-only")}>WhatsApp</span>
    </a>
  );
}
