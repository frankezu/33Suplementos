import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel" },
  // Propio: el panel no se muestra en buscadores aunque se saque el de la tienda.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="panel-admin flex flex-1 flex-col bg-estante-hondo">{children}</div>;
}
