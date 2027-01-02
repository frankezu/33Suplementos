import { getCatalogo } from "@/lib/catalogo";
import { baseDelSitio } from "@/lib/compartir";
import { archivoDeProductos } from "@/lib/google";

export const dynamic = "force-static";
export const revalidate = 300;

/** Los productos para Google Shopping (Merchant Center). Solo lo que ya se ve en la tienda. */
export async function GET() {
  return new Response(archivoDeProductos(await getCatalogo(), baseDelSitio()), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
