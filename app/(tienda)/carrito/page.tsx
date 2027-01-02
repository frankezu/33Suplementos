import type { Metadata } from "next";
import { Pagina } from "@/components/layout/pagina";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { Carrito } from "./carrito";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };
export const revalidate = 300;

export default async function PaginaCarrito() {
  const [variantes, config] = await Promise.all([getCatalogo(), getConfig()]);
  return (
    <Pagina titulo={{ fuerte: "Tu", fino: "carrito" }}>
      <Carrito
        variantes={variantes}
        descuentoPct={config.descuentoTransferencia}
        whatsapp={config.whatsappTienda}
      />
    </Pagina>
  );
}
