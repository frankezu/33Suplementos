import type { Metadata } from "next";
import { Inter } from "next/font/google";

// Va acá y no en `app/layout.tsx`: así la tienda no la descarga.
const fuentePanel = Inter({
  variable: "--fuente-panel",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel" },
  // Propio: el panel no se muestra en buscadores aunque se saque el de la tienda.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`panel-admin ${fuentePanel.variable} flex flex-1 flex-col bg-fondo font-texto`}>
      {children}
    </div>
  );
}
