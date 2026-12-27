"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BOTON_SECUNDARIO } from "@/components/admin/clases";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { cn } from "@/lib/utils";

type BotonConfirmarProps = {
  /** Lo que dice el botón, con su ícono. */
  children: React.ReactNode;
  /** Para el lector de pantalla, si no hay pregunta. */
  nombre: string;
  pregunta?: string;
  /** El botón que dice que sí: "Sí, cancelar". */
  confirmar: string;
  className: string;
  /** Cómo se ve el que dice que sí. */
  classNameConfirmar: string;
  onConfirmar: () => void;
  disabled?: boolean;
};

/** El primer toque muestra la confirmación en el mismo lugar. */
export function BotonConfirmar({
  children,
  nombre,
  pregunta,
  confirmar,
  className,
  classNameConfirmar,
  onConfirmar,
  disabled,
}: BotonConfirmarProps) {
  const [abierta, setAbierta] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const volverAlBoton = useRef(false);
  const idPregunta = useId();

  // Otro botón está guardando: la confirmación ya no corresponde a lo que se va a ver.
  if (abierta && disabled) setAbierta(false);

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
    setAbierta(false);
  }

  if (!abierta) {
    return (
      <button
        ref={boton}
        type="button"
        disabled={disabled}
        onClick={(evento) => {
          frenarDobleToque(evento);
          setAbierta(true);
        }}
        className={className}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={pregunta ? undefined : nombre}
      aria-labelledby={pregunta ? idPregunta : undefined}
      className="flex flex-col gap-2"
    >
      {pregunta && (
        <p id={idPregunta} className="font-bold">
          {pregunta}
        </p>
      )}
      <div className="grid grid-cols-[2fr_1fr] gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={(evento) => {
            cerrar(evento);
            onConfirmar();
          }}
          className={cn(classNameConfirmar, "px-3")}
        >
          {confirmar}
        </button>
        <button
          ref={no}
          type="button"
          disabled={disabled}
          onClick={cerrar}
          className={BOTON_SECUNDARIO}
        >
          No
        </button>
      </div>
    </div>
  );
}
