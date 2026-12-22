import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      // Tema oscuro único: la clase "dark" activa las variantes oscuras de shadcn.
      className={`dark ${fuenteTitulo.variable} ${fuenteTexto.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-fondo text-texto font-texto">
        {children}
      </body>
    </html>
  );
}
