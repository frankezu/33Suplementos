"use client";

import { useState, useTransition } from "react";
import { BotonConfirmar } from "@/components/admin/boton-confirmar";
import { BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { llamar } from "@/components/admin/llamar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import type { Resultado } from "@/lib/admin/accion";
import type { Cambio, EstadoPedido, Paso } from "@/lib/admin/estados";

export type CambiarEstado = (entrada: {
  id: number;
  desde: EstadoPedido;
  hasta: EstadoPedido;
}) => Promise<Resultado<Cambio>>;

/** Un solo "guardando" por pedido: mientras tanto se desactivan todos sus botones. */
export function useGuardar() {
  const [guardando, iniciar] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function guardar<T>(accion: () => Promise<Resultado<T>>, alTerminar: (datos: T) => void) {
    setError(null);
    iniciar(async () => {
      const resultado = await llamar(accion);
      if (resultado.ok) alTerminar(resultado.datos);
      else setError(resultado.error);
    });
  }

  return { guardando, error, guardar };
}

type PasosPedidoProps = {
  pedidoId: number;
  pasos: Paso[];
  guardando: boolean;
  onPaso: (hasta: EstadoPedido) => void;
};

export function PasosPedido({ pedidoId, pasos, guardando, onPaso }: PasosPedidoProps) {
  return pasos.map(({ hasta, texto, tipo, pregunta }) =>
    pregunta ? (
      <BotonConfirmar
        key={hasta}
        texto={texto}
        pregunta={pregunta.texto(pedidoId)}
        confirmar={pregunta.confirmar}
        principal={tipo === "principal"}
        onConfirmar={() => onPaso(hasta)}
        disabled={guardando}
      />
    ) : (
      <button
        key={hasta}
        type="button"
        disabled={guardando}
        onClick={(evento) => {
          // Al cambiar el estado aparece otro botón bajo el dedo.
          frenarDobleToque(evento);
          onPaso(hasta);
        }}
        className={tipo === "principal" ? BOTON_PANEL : BOTON_SECUNDARIO}
      >
        {texto}
      </button>
    ),
  );
}
