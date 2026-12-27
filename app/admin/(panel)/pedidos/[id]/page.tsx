import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cambiarEstadoPedido, guardarNotasPedido } from "@/app/admin/(panel)/pedidos/acciones";
import { DetallePedido } from "@/components/admin/detalle-pedido";
import { EtiquetaEstado } from "@/components/admin/estado";
import { Espera } from "@/components/admin/ir";
import { FOCO } from "@/components/layout/foco";
import { direccionDeEstado, leerEstado, leerNumero } from "@/lib/admin/estados";
import { leerPedido } from "@/lib/admin/pedidos";
import { exigirAdmin } from "@/lib/admin/sesion";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ desde?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = leerNumero((await params).id);
  return { title: id ? `Pedido #${id}` : "Pedido" };
}

export default async function Pedido({ params, searchParams }: Props) {
  await exigirAdmin();
  const id = leerNumero((await params).id);
  const pedido = id ? await leerPedido(id) : null;
  if (!pedido) notFound();
  // De donde se vino: si acá se cobra, se vuelve a Pendientes y no a Pagados.
  const desde = leerEstado((await searchParams).desde) ?? pedido.estado;

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={direccionDeEstado(desde)}
        className={`flex h-11 items-center self-start text-texto-suave hover:text-texto ${FOCO}`}
      >
        ← Pedidos
        <Espera />
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="font-titulo text-2xl font-bold tracking-tight">Pedido #{pedido.id}</h1>
        <p className="text-texto-suave first-letter:uppercase">{pedido.fecha}</p>
        <EtiquetaEstado estado={pedido.estado} />
      </div>
      <DetallePedido
        key={pedido.id}
        pedido={pedido}
        cambiar={cambiarEstadoPedido}
        guardarNotas={guardarNotasPedido}
      />
    </div>
  );
}
