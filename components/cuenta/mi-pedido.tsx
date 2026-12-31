"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import {
  CLASES_CONTORNO,
  CLASES_PELIGRO,
  CLASES_WHATSAPP,
} from "@/components/layout/boton-link";
import { DatosTransferencia } from "@/components/pedido/datos-transferencia";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import type { Resultado } from "@/lib/admin/accion";
import type { EstadoPedido } from "@/lib/admin/estados";
import { accionDe } from "@/lib/cuenta/accion";
import type { MiPedido as Pedido } from "@/lib/cuenta/pedidos";
import { formatearPesos } from "@/lib/formato";
import { olvidarUltimoPedido } from "@/lib/pedidos/ultimo";
import { cn } from "@/lib/utils";

/** El estado, dicho para quien compró. */
const ESTADO: Record<EstadoPedido, string> = {
  "pendiente de pago": "Falta el pago",
  pagado: "Pagado",
  retirado: "Retirado",
  cancelado: "Cancelado",
};

type MiPedidoProps = {
  pedido: Pedido;
  /** A dónde transferir. */
  cuenta: { alias: string; cvu: string; titular: string };
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkEntrega: string | null;
  linkConsulta: string | null;
  cancelar: (id: number) => Promise<Resultado>;
};

export function MiPedido({ pedido, cuenta, linkEntrega, linkConsulta, cancelar }: MiPedidoProps) {
  const { id, estado, descuento, total } = pedido;
  const accion = accionDe(pedido);
  const titulo = useRef<HTMLHeadingElement>(null);
  const estadoAnterior = useRef(estado);

  // El botón que se tocó ya no está: el foco va al pedido y no queda en la nada.
  useEffect(() => {
    if (estadoAnterior.current === estado) return;
    estadoAnterior.current = estado;
    if (document.activeElement === document.body) titulo.current?.focus({ preventScroll: true });
  }, [estado]);

  return (
    <article
      aria-labelledby={`pedido-${id}`}
      className="flex flex-col gap-5 papel px-5 py-6 shadow-panel sm:px-8 sm:py-8"
    >
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            ref={titulo}
            id={`pedido-${id}`}
            tabIndex={-1}
            className="font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca outline-none"
          >
            Pedido #{id}
          </h2>
          <p role="status" className="font-bold">
            {ESTADO[estado]}
          </p>
        </div>
        <p className="text-sm text-texto-suave first-letter:uppercase">{pedido.fecha}</p>
      </header>
      <ul className="flex flex-col gap-2">
        {pedido.lineas.map((linea) => (
          <li key={linea.id} className="flex justify-between gap-4">
            <span className="min-w-0 wrap-anywhere">
              {linea.cantidad} × {linea.titulo}
            </span>
            <span className="shrink-0">{formatearPesos(linea.subtotal)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-4 text-lg font-bold">
        <span>{textoTotal(total, descuento)}</span>
        <span className="shrink-0">{formatearPesos(total)}</span>
      </p>
      {accion === "pagar" && (
        <>
          <DatosTransferencia {...cuenta} copiarComoLink />
          <Cancelar id={id} linkConsulta={linkConsulta} cancelar={() => cancelar(id)} />
        </>
      )}
      {accion === "coordinar" && linkEntrega && (
        <a
          href={linkEntrega}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(CLASES_WHATSAPP, "sm:w-full")}
        >
          <IconoWhatsApp />
          Coordinar entrega
        </a>
      )}
    </article>
  );
}

function textoTotal(total: number, descuento: number): string {
  if (descuento <= 0) return "Total";
  return `Total con ${Math.round((descuento / (total + descuento)) * 100)}% de descuento`;
}

type CancelarProps = {
  id: number;
  linkConsulta: string | null;
  cancelar: () => Promise<Resultado>;
};

/** En dos toques: el segundo, después de leer qué hacer si ya se transfirió. */
function Cancelar({ id, linkConsulta, cancelar }: CancelarProps) {
  const router = useRouter();
  const [preguntando, setPreguntando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelando, empezar] = useTransition();
  const pregunta = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const yaPregunto = useRef(false);

  useEffect(() => {
    if (preguntando) pregunta.current?.focus();
    else if (yaPregunto.current) boton.current?.focus();
    yaPregunto.current = preguntando;
  }, [preguntando]);

  const confirmar = () =>
    empezar(async () => {
      setError(null);
      let fallo: string | null;
      try {
        const respuesta = await cancelar();
        fallo = respuesta.ok ? null : respuesta.error;
        if (respuesta.ok) olvidarUltimoPedido(id);
      } catch {
        fallo = "Se cortó la conexión. Probá de nuevo.";
      }
      // Hasta que llega el pedido como quedó, el botón sigue diciendo "Cancelando…".
      empezar(() => (fallo ? setError(fallo) : router.refresh()));
    });

  if (!preguntando) {
    return (
      <button
        ref={boton}
        type="button"
        className={cn(CLASES_CONTORNO, "text-aviso sm:w-full")}
        onClick={(evento) => {
          frenarDobleToque(evento.nativeEvent);
          setPreguntando(true);
        }}
      >
        <X aria-hidden />
        Cancelar pedido
      </button>
    );
  }
  return (
    <div
      ref={pregunta}
      role="group"
      tabIndex={-1}
      aria-label="¿Cancelar este pedido?"
      className="flex flex-col gap-4 outline-none"
    >
      <div>
        <p className="font-bold">¿Cancelar este pedido?</p>
        <p>
          Si ya transferiste,{" "}
          {linkConsulta ? (
            <a
              href={linkConsulta}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-sm underline underline-offset-4 outline-offset-2 outline-current hover:decoration-2 focus-visible:outline-2"
            >
              escribinos por WhatsApp
            </a>
          ) : (
            "escribinos"
          )}{" "}
          antes de cancelar.
        </p>
      </div>
      <p role="alert" className="text-aviso empty:hidden">
        {error}
      </p>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          disabled={cancelando}
          aria-busy={cancelando}
          className={cn(CLASES_PELIGRO, "sm:w-full")}
          onClick={(evento) => {
            frenarDobleToque(evento.nativeEvent);
            confirmar();
          }}
        >
          <X aria-hidden />
          {cancelando ? "Cancelando…" : "Sí, cancelar"}
        </button>
        <button
          type="button"
          disabled={cancelando}
          className={cn(CLASES_CONTORNO, "sm:w-full")}
          onClick={(evento) => {
            frenarDobleToque(evento.nativeEvent);
            setError(null);
            setPreguntando(false);
          }}
        >
          No, conservarlo
        </button>
      </div>
    </div>
  );
}
