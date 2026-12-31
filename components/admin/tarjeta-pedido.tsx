"use client";

import { ChevronRight, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Aviso } from "@/components/admin/aviso";
import { BotonWhatsApp } from "@/components/admin/boton-whatsapp";
import { TARJETA } from "@/components/admin/clases";
import { EtiquetaEstado } from "@/components/admin/estado";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { Espera } from "@/components/admin/ir";
import { ItemPedido } from "@/components/admin/item-pedido";
import { PasosPedido, useGuardar, type CambiarEstado } from "@/components/admin/pasos-pedido";
import { FOCO } from "@/components/layout/foco";
import {
  direccionDePedido,
  faltantes,
  PASOS_PEDIDO,
  textoFaltantes,
  type Cambio,
  type EstadoPedido,
  type PedidoDeLista,
} from "@/lib/admin/estados";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { completarNumero } from "@/lib/contacto";
import { formatearPesos } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { linkWhatsApp, textoAlCliente } from "@/lib/whatsapp";

type TarjetaPedidoProps = {
  pedido: PedidoDeLista;
  /** Para una lista con pedidos de varios estados. */
  conEstado?: boolean;
  cambiar: CambiarEstado;
  onCambio: (hasta: EstadoPedido, cambio: Cambio) => void;
};

/** Un pedido en la lista: lo justo para cobrarlo o entregarlo sin abrirlo. */
export function TarjetaPedido({ pedido, conEstado, cambiar, onCambio }: TarjetaPedidoProps) {
  const { id, estado } = pedido;
  const { guardando, pasandoA, error, guardar } = useGuardar();
  const whatsapp = linkWhatsApp(
    completarNumero(pedido.whatsapp),
    textoAlCliente(pedido.nombre, id),
  );
  const pasos = PASOS_PEDIDO[estado].filter((paso) => paso.tipo === "principal");
  const falto = textoFaltantes(faltantes(pedido));

  return (
    <article className={cn(TARJETA, "group")}>
      <div className="flex flex-col">
        <h2 className="text-lg font-bold">
          <Link
            href={direccionDePedido(id, estado)}
            className={cn(FOCO, "-mt-2 flex min-h-11 items-center gap-3 hover:text-accion")}
          >
            <span className="min-w-0 flex-1 wrap-break-word">{pedido.nombre}</span>
            <span>{formatearPesos(pedido.total)}</span>
            <ChevronRight aria-hidden className="-mx-1.5 size-5 shrink-0 text-texto-suave" />
            <Espera />
          </Link>
        </h2>
        <p className="text-sm text-texto-suave">
          Pedido #{id} · {pedido.fecha}
        </p>
        {/* En "Cancelados" también: dice quién lo canceló. */}
        {(conEstado || estado === "cancelado") && (
          <p className="mt-1 text-sm">
            <EtiquetaEstado pedido={pedido} />
          </p>
        )}
      </div>
      <ul className="flex flex-col gap-2">
        {pedido.items.map((item) => (
          <li key={item.varianteId}>
            <ItemPedido item={item} />
          </li>
        ))}
      </ul>
      {falto && (
        <p className="flex gap-1.5 text-sm font-bold text-pendiente">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 wrap-break-word">{falto}</span>
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        {/* Al confirmar, "No" ocupa su lugar. */}
        <div className="group-has-data-confirmando:hidden">
          {whatsapp && <BotonWhatsApp href={whatsapp} acompanado={pasos.length > 0} />}
        </div>
        <PasosPedido
          pasos={pasos}
          guardando={guardando}
          pasandoA={pasandoA}
          aLaDerecha
          onPaso={(hasta) =>
            guardar(
              () => cambiar({ id, desde: estado, hasta }),
              (cambio) => onCambio(hasta, cambio),
              hasta,
            )
          }
        />
      </div>
      <Aviso>{error}</Aviso>
      {error === SIN_SESION && <EntrarEnOtraPestana />}
    </article>
  );
}
