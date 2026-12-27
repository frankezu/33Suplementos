"use client";

import { Undo2 } from "lucide-react";
import { useState, useTransition } from "react";
import { BotonConfirmar } from "@/components/admin/boton-confirmar";
import { BOTON_CANCELAR, BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { ASPECTO_ESTADO } from "@/components/admin/estado";
import { llamar } from "@/components/admin/llamar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import type { Resultado } from "@/lib/admin/accion";
import type { Cambio, EstadoPedido, Paso } from "@/lib/admin/estados";
import { cn } from "@/lib/utils";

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
      // Después de esperar hay que volver a iniciarla: así el aviso aparece junto con la lista nueva
      // y no antes, que movía todo dos veces.
      iniciar(() => {
        if (resultado.ok) alTerminar(resultado.datos);
        else setError(resultado.error);
      });
    });
  }

  return { guardando, error, guardar };
}

type PasosPedidoProps = {
  pasos: Paso[];
  guardando: boolean;
  onPaso: (hasta: EstadoPedido) => void;
};

/**
 * Lleno, con el color del estado al que lleva. En la computadora, el que confirma mide lo mismo que
 * el que reemplaza: el segundo toque cae entero sobre él.
 */
const lleno = (hasta: EstadoPedido) =>
  cn(BOTON_PANEL, "sm:min-w-52", ASPECTO_ESTADO[hasta].lleno);

function clases({ tipo, hasta }: Paso) {
  if (tipo === "principal") return lleno(hasta);
  return tipo === "cancelar" ? BOTON_CANCELAR : BOTON_SECUNDARIO;
}

function Contenido({ paso: { tipo, hasta, texto } }: { paso: Paso }) {
  const { Icono, claro } = ASPECTO_ESTADO[hasta];
  return (
    <>
      {tipo === "volver" ? (
        <Undo2 aria-hidden />
      ) : (
        <Icono aria-hidden strokeWidth={2.5} className={tipo === "secundario" ? claro : undefined} />
      )}
      {texto}
    </>
  );
}

export function PasosPedido({ pasos, guardando, onPaso }: PasosPedidoProps) {
  return pasos.map((paso) => {
    const { hasta, texto, confirmar } = paso;
    return confirmar ? (
      <BotonConfirmar
        key={hasta}
        nombre={texto}
        confirmar={confirmar}
        className={clases(paso)}
        classNameConfirmar={lleno(hasta)}
        onConfirmar={() => onPaso(hasta)}
        disabled={guardando}
      >
        <Contenido paso={paso} />
      </BotonConfirmar>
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
        className={clases(paso)}
      >
        <Contenido paso={paso} />
      </button>
    );
  });
}
