import { salirAdmin } from "@/app/admin/entrar/acciones";
import { Barra, type Pestana } from "@/components/admin/barra";
import { TENUE } from "@/components/admin/clases";
import { exigirAdmin } from "@/lib/admin/sesion";

const PESTANAS: Pestana[] = [
  { texto: "Pedidos", href: "/admin", incluye: ["/admin/pedidos"] },
  { texto: "Productos", href: "/admin/productos", incluye: ["/admin/productos/"] },
  { texto: "Ajustes", href: "/admin/tienda" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await exigirAdmin();
  return (
    // Sin `loading.tsx` a propósito: vaciaba la pantalla en cada toque. Lo que se ve queda, más
    // tenue si el servidor tarda, hasta que llega lo nuevo.
    <div className="group/panel flex flex-1 flex-col">
      <Barra pestanas={PESTANAS} salir={salirAdmin} />
      {/* Un formulario con la barra de guardar al final llega hasta abajo de todo. */}
      <main className={`mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-20 has-data-termina-en-barra:pb-0 ${TENUE} group-has-data-espera/panel:opacity-50 group-has-data-espera/panel:delay-150`}>{children}</main>
    </div>
  );
}
