"use client";

import Link from "next/link";
import { Aviso } from "@/components/admin/aviso";
import { BOTON_SECUNDARIO } from "@/components/admin/clases";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { PasosPedido, useGuardar, type CambiarEstado } from "@/components/admin/pasos-pedido";
import {
  PASOS_PEDIDO,
  type EstadoPedido,
  type Faltante,
  type PedidoDeLista,
} from "@/lib/admin/estados";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { completarNumero } from "@/lib/contacto";
import { formatearPesos } from "@/lib/formato";
import { linkWhatsApp, textoAlCliente } from "@/lib/whatsapp";

type TarjetaPedidoProps = {
  pedido: PedidoDeLista;
  cambiar: CambiarEstado;
  onCambio: (hasta: EstadoPedido, faltantes: Faltante[]) => void;
};

/** Un pedido en la lista: lo justo para cobrarlo o entregarlo sin abrirlo. */
export function TarjetaPedido({ pedido, cambiar, onCambio }: TarjetaPedidoProps) {
  const { id, estado } = pedido;
  const { guardando, error, guardar } = useGuardar();
  const whatsapp = linkWhatsApp(
    completarNumero(pedido.whatsapp),
    textoAlCliente(pedido.nombre, id),
  );

  return (
    <article className="flex flex-col gap-4 bg-estante p-4 shadow-panel">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm text-texto-suave">
          Pedido #{id} · {pedido.fecha}
        </h2>
        <p className="flex items-baseline justify-between gap-3 text-lg font-bold">
          <span className="min-w-0 wrap-break-word">{pedido.nombre}</span>
          <span>{formatearPesos(pedido.total)}</span>
        </p>
      </div>
      <ul className="flex flex-col gap-1">
        {pedido.items.map((item) => (
          <li key={item.varianteId}>
            {item.cantidad} × {item.titulo}
          </li>
        ))}
      </ul>
      <PasosPedido
        pedidoId={id}
        pasos={PASOS_PEDIDO[estado].filter((paso) => paso.tipo === "principal")}
        guardando={guardando}
        onPaso={(hasta) =>
          guardar(
            () => cambiar({ id, desde: estado, hasta }),
            ({ faltantes }) => onCambio(hasta, faltantes),
          )
        }
      />
      <Aviso>{error}</Aviso>
      {error === SIN_SESION && <EntrarEnOtraPestana />}
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={BOTON_SECUNDARIO}>
            WhatsApp
          </a>
        )}
        <Link href={`/admin/pedidos/${id}`} className={BOTON_SECUNDARIO}>
          Ver pedido
        </Link>
      </div>
    </article>
  );
}
