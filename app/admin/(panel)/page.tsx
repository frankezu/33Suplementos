import type { Metadata } from "next";
import Link from "next/link";
import { cambiarEstadoPedido } from "@/app/admin/(panel)/pedidos/acciones";
import { ActualizarAlVolver } from "@/components/admin/actualizar-al-volver";
import { BOTON_SECUNDARIO } from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import { ListaPedidos } from "@/components/admin/lista-pedidos";
import { PestanasEstado } from "@/components/admin/pestanas-estado";
import { ESTADOS, leerNumero, type EstadoPedido } from "@/lib/admin/estados";
import { contarPendientes, listarPedidos } from "@/lib/admin/pedidos";
import { exigirAdmin } from "@/lib/admin/sesion";

export const metadata: Metadata = { title: "Pedidos" };

const TEXTOS: Record<EstadoPedido, { pestana: string; vacio: string }> = {
  "pendiente de pago": { pestana: "Pendientes", vacio: "No hay pedidos pendientes." },
  pagado: { pestana: "Pagados", vacio: "No hay pedidos pagados." },
  retirado: { pestana: "Retirados", vacio: "No hay pedidos retirados." },
  cancelado: { pestana: "Cancelados", vacio: "No hay pedidos cancelados." },
};

function direccion(estado: EstadoPedido, antes?: number) {
  const consulta = new URLSearchParams();
  if (estado !== "pendiente de pago") consulta.set("estado", estado);
  if (antes) consulta.set("antes", String(antes));
  return consulta.size ? `/admin?${consulta}` : "/admin";
}

export default async function Pedidos({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string | string[]; antes?: string | string[] }>;
}) {
  await exigirAdmin();
  const consulta = await searchParams;
  const estado = ESTADOS.find((e) => e === consulta.estado) ?? "pendiente de pago";
  const antesDe = leerNumero(consulta.antes);
  const [{ pedidos, hayMas }, pendientes] = await Promise.all([
    listarPedidos({ estado, antesDe }),
    contarPendientes(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <ActualizarAlVolver />
      <h1 className="font-titulo text-2xl font-bold tracking-tight">Pedidos</h1>
      <PestanasEstado
        pestanas={ESTADOS.map((e) => ({
          estado: e,
          href: direccion(e),
          texto: TEXTOS[e].pestana,
          cuantos: e === "pendiente de pago" ? pendientes : undefined,
        }))}
        actual={direccion(estado)}
      >
        {/* Con la clave, el aviso del último cambio no pasa de una pestaña a otra. */}
        <ListaPedidos
          key={direccion(estado, antesDe)}
          pedidos={pedidos}
          vacio={TEXTOS[estado].vacio}
          cambiar={cambiarEstadoPedido}
        />
        {hayMas && (
          <Link href={direccion(estado, pedidos.at(-1)?.id)} className={BOTON_SECUNDARIO}>
            Ver anteriores
            <Espera />
          </Link>
        )}
      </PestanasEstado>
    </div>
  );
}
