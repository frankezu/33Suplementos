import type { Metadata } from "next";
import type { Producto } from "@/lib/catalogo/productos";
import { sitio } from "@/lib/plantilla-mail";

/** Lo que se ve al compartir un link por WhatsApp o redes: imagen, título y descripción. */

/** La dirección que se antepone a las imágenes: tienen que ir completas. */
export function baseDelSitio(): URL {
  // `URL` la carga Netlify sola.
  return new URL(sitio() || process.env.URL || "http://localhost:3000");
}

/**
 * Sin foto va la imagen general. El título y la descripción los completa Next con los de cada
 * página. La que lo define reemplaza entero al de `app/layout.tsx`.
 */
export function openGraph(imagen?: string | null): Metadata["openGraph"] {
  return {
    siteName: "33 Suplementos",
    locale: "es_AR",
    type: "website",
    images: [imagen || "/compartir.jpg"],
  };
}

/** Sin precio: WhatsApp guarda la vista previa y quedaría viejo. */
export function descripcionProducto(p: Pick<Producto, "categoria" | "resumen">): string {
  return `${[p.categoria, p.resumen].filter(Boolean).join(" · ")}. Retirás en Allen.`;
}
