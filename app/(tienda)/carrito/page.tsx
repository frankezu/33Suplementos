import type { Metadata } from "next";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { Carrito } from "./carrito";

export const metadata: Metadata = { title: "Carrito" };
export const revalidate = 300;

export default async function PaginaCarrito() {
  const [variantes, config] = await Promise.all([getCatalogo(), getConfig()]);
  return (
    <>
      <h1 className="mb-4 font-titulo text-3xl font-bold">Carrito</h1>
      <Carrito variantes={variantes} descuentoPct={config.descuentoTransferencia} />
    </>
  );
}
