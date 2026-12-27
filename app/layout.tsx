import type { Metadata } from "next";
import { Inter, Space_Grotesk, Unbounded } from "next/font/google";
import "./globals.css";

const fuenteMarca = Unbounded({
  variable: "--fuente-marca",
  subsets: ["latin"],
});

const fuenteTitulo = Space_Grotesk({
  variable: "--fuente-titulo",
  subsets: ["latin"],
});

const fuenteTexto = Inter({
  variable: "--fuente-texto",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "33 Suplementos",
    template: "%s · 33 Suplementos",
  },
  description: "Suplementos para tu entrenamiento. Retiro en el gimnasio.",
  // Tienda en prueba: que los buscadores no la muestren. Se saca al abrir al público.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      // Al cambiar de página, Next va directo; el deslizamiento es solo dentro de la misma.
      data-scroll-behavior="smooth"
      // Tema oscuro único: la clase "dark" activa las variantes oscuras de shadcn.
      className={`dark ${fuenteMarca.variable} ${fuenteTitulo.variable} ${fuenteTexto.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-fondo text-texto font-texto">
        {children}
      </body>
    </html>
  );
}
