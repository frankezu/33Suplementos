"use client";

import { usePathname } from "next/navigation";
import { BotonFlotante } from "@/components/whatsapp/boton-flotante";
import { useBajando } from "@/components/whatsapp/use-bajando";

/** En la lista el botón tapa precios: es más chico y se esconde mientras se baja. */
function FlotanteLista({ href }: { href: string }) {
  return <BotonFlotante href={href} compacto escondido={useBajando()} />;
}

/** En gracias no aparece: ahí el botón de WhatsApp que importa es el de coordinar la entrega. */
export function Flotante({ href }: { href: string }) {
  const ruta = usePathname();
  if (ruta === "/gracias") return null;
  // Al salir de la lista se desmonta, así que nunca queda escondido en otra página.
  return ruta === "/productos" ? <FlotanteLista href={href} /> : <BotonFlotante href={href} />;
}
