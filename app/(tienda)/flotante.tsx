"use client";

import { usePathname } from "next/navigation";
import { BotonFlotante } from "@/components/whatsapp/boton-flotante";
import { useBajando } from "@/components/whatsapp/use-bajando";

/** En el celular tapa precios y botones: aparece recién al subir y se esconde al bajar. */
function FlotanteDePagina({ href }: { href: string }) {
  return <BotonFlotante href={href} escondido={useBajando()} />;
}

/**
 * En el carrito y en "Mi cuenta" taparía los campos y los botones. En gracias, el botón de WhatsApp que importa es el de coordinar
 * la entrega.
 */
const SIN_FLOTANTE = ["/carrito", "/cuenta", "/gracias"];

export function Flotante({ href }: { href: string }) {
  const ruta = usePathname();
  if (SIN_FLOTANTE.includes(ruta)) return null;
  // Con la ruta de key, arranca de nuevo en cada página: no hereda si se bajaba en la anterior.
  return <FlotanteDePagina key={ruta} href={href} />;
}
