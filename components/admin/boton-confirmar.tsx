"use client";

import { useEffect, useRef, useState } from "react";
import { ANCHO_TEXTO, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { cn } from "@/lib/utils";

type BotonConfirmarProps = {
  /** Lo que dice el botón, con su ícono. */
  children: React.ReactNode;
  /** Qué se confirma, para el lector de pantalla. */
  nombre: string;
  /** El botón que dice que sí: "Sí, cancelar". Más corto que el primero: ocupa su mismo lugar. */
  confirmar: string;
  className: string;
  /** Cómo se ve el que dice que sí. */
  classNameConfirmar: string;
  onConfirmar: () => void;
  disabled?: boolean;
  /** El botón está contra el borde derecho: "No" va del otro lado. */
  aLaDerecha?: boolean;
};

/** El primer toque muestra la confirmación en el mismo lugar, sin mover nada. */
export function BotonConfirmar({
  children,
  nombre,
  confirmar,
  className,
  classNameConfirmar,
  onConfirmar,
  disabled,
  aLaDerecha,
}: BotonConfirmarProps) {
  /** El ancho del botón que se tocó, para el que confirma. Null: todavía no se tocó. */
  const [ancho, setAncho] = useState<number | null>(null);
  const abierta = ancho !== null;
  const boton = useRef<HTMLButtonElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const volverAlBoton = useRef(false);

  // Otro botón está guardando: la confirmación ya no corresponde a lo que se va a ver.
  if (abierta && disabled) setAncho(null);

  useEffect(() => {
    if (abierta) return no.current?.focus();
    // Mientras se guarda el botón está desactivado y no toma el foco: se espera.
    if (!volverAlBoton.current || disabled) return;
    volverAlBoton.current = false;
    // Si el foco ya se llevó a otro lado, como al resultado, no se le quita.
    if (document.activeElement === document.body) boton.current?.focus();
  }, [abierta, disabled]);

  function cerrar(evento: React.MouseEvent) {
    frenarDobleToque(evento);
    volverAlBoton.current = true;
    setAncho(null);
  }

  if (!abierta) {
    return (
      <button
        ref={boton}
        type="button"
        disabled={disabled}
        onClick={(evento) => {
          frenarDobleToque(evento);
          setAncho(evento.currentTarget.getBoundingClientRect().width);
        }}
        className={className}
      >
        {children}
      </button>
    );
  }

  const botonNo = (
    <button
      ref={no}
      type="button"
      disabled={disabled}
      onClick={cerrar}
      // Con más margen no entran los dos a 320 px.
      className={cn(BOTON_SECUNDARIO, ANCHO_TEXTO, "px-3")}
    >
      No
    </button>
  );

  return (
    <div
      role="group"
      aria-label={nombre}
      data-confirmando
      className={cn("flex gap-2", aLaDerecha ? "flex-1 justify-between" : "self-start")}
    >
      {aLaDerecha && botonNo}
      <button
        type="button"
        disabled={disabled}
        onClick={(evento) => {
          cerrar(evento);
          onConfirmar();
        }}
        style={{ minWidth: ancho }}
        className={cn(classNameConfirmar, "px-2")}
      >
        {confirmar}
      </button>
      {!aLaDerecha && botonNo}
    </div>
  );
}
