"use client";

import { Undo2 } from "lucide-react";
import { useState, useTransition } from "react";
import { BotonConfirmar } from "@/components/admin/boton-confirmar";
import { ANCHO_TEXTO, BOTON_CANCELAR, BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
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
  /** El paso que se tocó, si lo que se guarda es un cambio de estado. */
  const [paso, setPaso] = useState<EstadoPedido | null>(null);
  const [error, setError] = useState<string | null>(null);

  function guardar<T>(
    accion: () => Promise<Resultado<T>>,
    alTerminar: (datos: T) => void,
    hasta: EstadoPedido | null = null,
  ) {
    setError(null);
    setPaso(hasta);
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

  return { guardando, pasandoA: guardando ? paso : null, error, guardar };
}

type PasosPedidoProps = {
  pasos: Paso[];
  guardando: boolean;
  /** El paso que se está guardando: su botón lo dice. */
  pasandoA: EstadoPedido | null;
  onPaso: (hasta: EstadoPedido) => void;
  /** Los botones van contra el borde derecho. */
  aLaDerecha?: boolean;
};

/** Lleno, con el color del estado al que lleva. */
const lleno = (hasta: EstadoPedido) => cn(BOTON_PANEL, ANCHO_TEXTO, ASPECTO_ESTADO[hasta].lleno);

function clases({ tipo, hasta }: Paso) {
  // `relative`, por el "Guardando…" que va encima.
  if (tipo === "principal") return cn(lleno(hasta), "relative");
  // Sin el margen de la izquierda, y no corrido: "Sí, cancelar" ocupa la misma caja y va lleno.
  if (tipo === "cancelar") return cn(BOTON_CANCELAR, "relative pl-0");
  return cn(BOTON_SECUNDARIO, ANCHO_TEXTO, "relative");
}

function Contenido({ paso: { tipo, hasta, texto }, pasando }: { paso: Paso; pasando: boolean }) {
  const { Icono, claro } = ASPECTO_ESTADO[hasta];
  const contenido = (
    <>
      {tipo === "volver" ? (
        <Undo2 aria-hidden />
      ) : (
        <Icono aria-hidden strokeWidth={2.5} className={tipo === "secundario" ? claro : undefined} />
      )}
      {texto}
    </>
  );
  if (!pasando) return contenido;
  return (
    <>
      {/* No se ve, pero ocupa su lugar: el botón mide lo mismo. */}
      <span className="invisible contents">{contenido}</span>
      <span className="absolute inset-0 flex items-center justify-center">Guardando…</span>
    </>
  );
}

export function PasosPedido({
  pasos,
  guardando,
  pasandoA,
  onPaso,
  aLaDerecha,
}: PasosPedidoProps) {
  return pasos.map((paso) => {
    const { hasta, texto, confirmar } = paso;
    const contenido = <Contenido paso={paso} pasando={pasandoA === hasta} />;
    return confirmar ? (
      <BotonConfirmar
        key={hasta}
        nombre={texto}
        confirmar={confirmar}
        className={clases(paso)}
        classNameConfirmar={lleno(hasta)}
        onConfirmar={() => onPaso(hasta)}
        disabled={guardando}
        aLaDerecha={aLaDerecha}
      >
        {contenido}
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
        {contenido}
      </button>
    );
  });
}
