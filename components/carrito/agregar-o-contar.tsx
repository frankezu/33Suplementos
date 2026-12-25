"use client";

import { useRef, type RefObject } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { Contador } from "./contador";
import { frenarDobleToque } from "./frenar-doble-toque";

type AgregarOContarProps = Omit<React.ComponentProps<typeof Contador>, "ref" | "refSumar"> & {
  onAgregar: () => void;
  /** Adónde va el foco al volver a 0 si lo que queda no lo puede recibir. */
  respaldo?: RefObject<HTMLElement | null>;
  /** El botón que agrega, o el link que lo reemplaza. Recibe el foco cuando se vuelve a 0. */
  children: (
    ref: (elemento: HTMLElement | null) => void,
    agregar: (evento: React.MouseEvent) => void,
  ) => React.ReactNode;
};

/** Con la cantidad en 0 muestra el botón que agrega; después, el contador. */
export function AgregarOContar(props: AgregarOContarProps) {
  const { onAgregar, onCambiar, respaldo, children, className, ...contador } = props;
  const boton = useRef<HTMLElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const sumar = useRef<HTMLButtonElement>(null);

  // El botón tocado desaparece. Se redibuja en el momento y el foco pasa al que lo reemplaza: si
  // no, con teclado se vuelve al principio de la página.
  function agregar(evento: React.MouseEvent) {
    frenarDobleToque(evento);
    flushSync(onAgregar);
    sumar.current?.focus({ preventScroll: true });
    // Que no quede tapado: la barra del carrito acaba de aparecer, y arriba está WhatsApp.
    caja.current?.scrollIntoView({ block: "nearest" });
  }
  function guardar(elemento: HTMLElement | null) {
    boton.current = elemento;
  }
  function cambiar(cantidad: number, evento: React.MouseEvent) {
    if (cantidad === 0) frenarDobleToque(evento);
    flushSync(() => onCambiar(cantidad, evento));
    if (cantidad > 0) return;
    // Si el contador sigue ahí, el foco no se movió.
    const destino = boton.current ?? (sumar.current ? null : respaldo?.current);
    destino?.focus({ preventScroll: true });
  }

  // eslint-disable-next-line react-hooks/refs -- children no los usa: solo se los pasa al botón.
  if (contador.cantidad === 0) return children(guardar, agregar);
  // En el celular, el margen de abajo deja lugar a la barra y a WhatsApp; en `lg`, solo a
  // WhatsApp; desde `xl`, WhatsApp ya no cae sobre la grilla.
  return (
    <Contador
      {...contador}
      ref={caja}
      refSumar={sumar}
      onCambiar={cambiar}
      className={cn(
        "scroll-mt-20 scroll-mb-36 lg:scroll-mt-24 lg:scroll-mb-34 xl:scroll-mb-6",
        className,
      )}
    />
  );
}
