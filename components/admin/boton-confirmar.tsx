"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";

type BotonConfirmarProps = {
  texto: string;
  pregunta: string;
  /** El botón que dice que sí: "Sí, cancelar". */
  confirmar: string;
  /** En violeta: es lo que se hace siempre, no algo para pensar dos veces. */
  principal?: boolean;
  onConfirmar: () => void;
  disabled?: boolean;
};

/** El primer toque muestra la pregunta en el mismo lugar. */
export function BotonConfirmar({
  texto,
  pregunta,
  confirmar,
  principal = false,
  onConfirmar,
  disabled,
}: BotonConfirmarProps) {
  const [abierta, setAbierta] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const volverAlBoton = useRef(false);
  const idPregunta = useId();
  const estilo = principal ? BOTON_PANEL : BOTON_SECUNDARIO;

  // Otro botón está guardando: la pregunta ya no corresponde a lo que se va a ver.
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
        className={estilo}
      >
        {texto}
      </button>
    );
  }

  return (
    <div role="group" aria-labelledby={idPregunta} className="flex flex-col gap-2">
      <p id={idPregunta} className="font-bold">
        {pregunta}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={(evento) => {
            cerrar(evento);
            onConfirmar();
          }}
          className={estilo}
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
