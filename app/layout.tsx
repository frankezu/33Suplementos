import type { Metadata } from "next";
import { Space_Grotesk, Unbounded } from "next/font/google";
import { baseDelSitio, openGraph } from "@/lib/compartir";
import "./globals.css";

const fuenteMarca = Unbounded({
  variable: "--fuente-marca",
  subsets: ["latin"],
});

const fuenteTitulo = Space_Grotesk({
  variable: "--fuente-titulo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: baseDelSitio(),
  title: {
    default: "33 Suplementos",
    template: "%s · 33 Suplementos",
  },
  description: "Suplementos de las mejores marcas. Comprá hoy y retirá mañana en Allen.",
  openGraph: openGraph(),
  // La tienda también responde en la dirección de Netlify: esta les dice a los buscadores cuál es
  // la principal. "./" es la de cada página, sin lo que venga después de "?".
  alternates: { canonical: "./" },
  // Demuestra a Google (Merchant Center) que el sitio es nuestro. No es secreta: sale en la página.
  verification: { google: "8FOpFzMvVBEy1-xqZ7sY6sgkT4AlhL5fxApKaazExnM" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      // Al cambiar de página, Next va directo; el deslizamiento es solo dentro de la misma.
      data-scroll-behavior="smooth"
      // Tema oscuro único: la clase "dark" activa las variantes oscuras de shadcn.
      className={`dark ${fuenteMarca.variable} ${fuenteTitulo.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-fondo text-texto font-texto">
        {children}
      </body>
    </html>
  );
}
