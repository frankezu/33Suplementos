import { BOTON_LIVIANO } from "@/components/admin/clases";
import { IconoWhatsApp } from "@/components/whatsapp/icono";

/** Solo el logo va en verde: el botón verde entero es "Marcar pagado". */
export function BotonWhatsApp({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={BOTON_LIVIANO}>
      <IconoWhatsApp className="text-whatsapp" />
      WhatsApp
    </a>
  );
}
