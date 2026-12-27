import type { Metadata } from "next";
import Link from "next/link";
import { buscarPedidosAdmin, cambiarEstadoPedido } from "@/app/admin/(panel)/pedidos/acciones";
import { ActualizarAlVolver } from "@/components/admin/actualizar-al-volver";
import { BuscadorPedidos } from "@/components/admin/buscador-pedidos";
import { BOTON_SECUNDARIO } from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import { ListaPedidos } from "@/components/admin/lista-pedidos";
import { PestanasEstado } from "@/components/admin/pestanas-estado";
import {
  direccionDeEstado,
  ESTADOS,
  leerEstado,
  leerNumero,
  type EstadoPedido,
} from "@/lib/admin/estados";
import { contarPedidos, listarPedidos } from "@/lib/admin/pedidos";
import { exigirAdmin } from "@/lib/admin/sesion";

export const metadata: Metadata = { title: "Pedidos" };

const TEXTOS: Record<EstadoPedido, { pestana: string; vacio: string }> = {
  "pendiente de pago": {
    pestana: "Pendientes",
    vacio: "No hay pedidos pendientes. Los nuevos aparecen acá apenas alguien compra.",
  },
  pagado: { pestana: "Pagados", vacio: "No hay pedidos pagados." },
  retirado: { pestana: "Retirados", vacio: "No hay pedidos retirados." },
  cancelado: { pestana: "Cancelados", vacio: "No hay pedidos cancelados." },
};

export default async function Pedidos({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string | string[]; antes?: string | string[] }>;
}) {
  await exigirAdmin();
  const consulta = await searchParams;
  const estado = leerEstado(consulta.estado) ?? "pendiente de pago";
  const antesDe = leerNumero(consulta.antes);
  const [{ pedidos, hayMas }, pendientes, pagados] = await Promise.all([
    listarPedidos({ estado, antesDe }),
    contarPedidos("pendiente de pago"),
    contarPedidos("pagado"),
  ]);
  // Los que esperan algo: el pago o que los retiren.
  const cuantos: Partial<Record<EstadoPedido, number>> = {
    "pendiente de pago": pendientes,
    pagado: pagados,
  };

  return (
    <div className="flex flex-col gap-4">
      <ActualizarAlVolver />
      <h1 className="font-titulo text-2xl font-bold tracking-tight">Pedidos</h1>
      <BuscadorPedidos buscar={buscarPedidosAdmin} cambiar={cambiarEstadoPedido}>
        <PestanasEstado
          pestanas={ESTADOS.map((e) => ({
            estado: e,
            href: direccionDeEstado(e),
            texto: TEXTOS[e].pestana,
            cuantos: cuantos[e],
          }))}
          actual={direccionDeEstado(estado)}
        >
          {/* Con la clave, el aviso del último cambio no pasa de una pestaña a otra. */}
          <ListaPedidos
            key={direccionDeEstado(estado, antesDe)}
            pedidos={pedidos}
            vacio={TEXTOS[estado].vacio}
            cambiar={cambiarEstadoPedido}
          />
          {hayMas && (
            <Link
              href={direccionDeEstado(estado, pedidos.at(-1)?.id)}
              className={BOTON_SECUNDARIO}
            >
              Ver anteriores
              <Espera />
            </Link>
          )}
        </PestanasEstado>
      </BuscadorPedidos>
    </div>
  );
}
