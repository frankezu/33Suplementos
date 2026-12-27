"use client";

// Lo que comparten los formularios del panel al guardar.

import { Check, Pencil, TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";
import { BOTON_GUARDAR, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";

/**
 * El primer campo con error, el aviso de cómo salió o el botón de guardar. `barra`: el mismo botón
 * en la barra fija. Si ya está a la vista, la página no se desplaza.
 */
type Destino = "error" | "resultado" | "guardar" | "barra";

function entera(elemento: HTMLElement) {
  const { top, bottom } = elemento.getBoundingClientRect();
  return top >= 0 && bottom <= window.innerHeight;
}

export function useEnfocar(guardando: boolean, inicial: Destino | null = null) {
  const formulario = useRef<HTMLFormElement>(null);
  const resultado = useRef<HTMLDivElement>(null);
  const botonGuardar = useRef<HTMLButtonElement>(null);
  const porEnfocar = useRef(inicial);

  // Se espera a que termine de guardar: mientras tanto los campos no toman el foco.
  useEffect(() => {
    const destino = porEnfocar.current;
    if (!destino || guardando) return;
    porEnfocar.current = null;
    const campo =
      destino === "error"
        ? formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
        : null;
    const alBoton = destino === "guardar" || destino === "barra";
    const elemento = campo ?? (alBoton ? botonGuardar.current : resultado.current);
    elemento?.focus({ preventScroll: true });
    if (destino !== "barra") elemento?.scrollIntoView({ block: "center" });
    else if (elemento && !entera(elemento)) elemento.scrollIntoView({ block: "nearest" });
  });

  /** Se enfoca en el próximo dibujo en el que ya no se esté guardando. */
  const enfocar = (destino: Destino) => {
    porEnfocar.current = destino;
  };

  return { formulario, resultado, botonGuardar, enfocar };
}

type PreguntaProps = {
  children: React.ReactNode;
  onConfirmar: () => void;
  onCorregir: () => void;
};

/** Lo que conviene confirmar, en el lugar del botón de guardar. */
export function Pregunta({ children, onConfirmar, onCorregir }: PreguntaProps) {
  const recuadro = useRef<HTMLDivElement>(null);
  const corregir = useRef<HTMLButtonElement>(null);

  // Se muestra desde arriba: centrando "Corregir", lo que se confirma podía quedar tapado por el
  // encabezado fijo. El deslizamiento lo decide el CSS, según se pida menos movimiento o no.
  useEffect(() => {
    corregir.current?.focus({ preventScroll: true });
    recuadro.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <div
      ref={recuadro}
      role="group"
      aria-labelledby="pregunta"
      // El margen deja libre el encabezado del panel, que mide 100 px.
      className="flex scroll-mt-28 flex-col gap-2"
    >
      <div className="flex gap-3 bg-pendiente-hondo p-4 font-bold">
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-pendiente" />
        <div id="pregunta" className="flex min-w-0 flex-col gap-2 wrap-break-word">
          {children}
        </div>
      </div>
      <button
        type="button"
        onClick={(evento) => {
          frenarDobleToque(evento);
          onConfirmar();
        }}
        className={BOTON_GUARDAR}
      >
        <Check aria-hidden strokeWidth={2.5} />
        Sí, guardar
      </button>
      <button
        ref={corregir}
        type="button"
        onClick={(evento) => {
          frenarDobleToque(evento);
          onCorregir();
        }}
        className={BOTON_SECUNDARIO}
      >
        <Pencil aria-hidden className="text-texto-suave" />
        Corregir
      </button>
    </div>
  );
}

/** Para cuando venció la sesión: en otra pestaña, así no se pierde lo escrito. */
export function EntrarEnOtraPestana({ className = BOTON_SECUNDARIO }: { className?: string }) {
  return (
    <a href="/admin/entrar" target="_blank" className={className}>
      Entrar en otra pestaña
    </a>
  );
}
