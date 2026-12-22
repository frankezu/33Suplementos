"use client";

import { usePathname } from "next/navigation";
import { BotonFlotante } from "@/components/whatsapp/boton-flotante";

/** En gracias no aparece: ahí el botón de WhatsApp que importa es el del comprobante. */
export function Flotante({ href }: { href: string }) {
  return usePathname() === "/gracias" ? null : <BotonFlotante href={href} />;
}
