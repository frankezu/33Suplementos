import { salirAdmin } from "@/app/admin/entrar/acciones";
import { Barra, type Pestana } from "@/components/admin/barra";
import { exigirAdmin } from "@/lib/admin/sesion";

const PESTANAS: Pestana[] = [
  { texto: "Pedidos", href: "/admin", incluye: ["/admin/pedidos"] },
  { texto: "Productos", href: "/admin/productos", incluye: ["/admin/productos/"] },
  { texto: "Tienda", href: "/admin/tienda" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await exigirAdmin();
  return (
    <>
      <Barra pestanas={PESTANAS} salir={salirAdmin} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-6 pb-20">{children}</main>
    </>
  );
}
