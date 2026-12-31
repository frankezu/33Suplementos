"use client";

import { Mail, ShieldCheck, ShoppingBag } from "lucide-react";
import { useEffect, useRef } from "react";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { CLASES_PASO } from "@/components/layout/boton-link";
import { DOBLE_TOQUE_MS } from "@/lib/doble-toque";
import type { EstadoDelMail } from "@/lib/pedidos/borrador";
import { cn } from "@/lib/utils";

const PASOS = {
  "sin verificar": { clases: CLASES_PASO.enviar, Icono: Mail },
  "esperando código": { clases: CLASES_PASO.verificar, Icono: ShieldCheck },
  verificado: { clases: CLASES_PASO.confirmar, Icono: ShoppingBag },
};

type BotonPasoProps = {
  estado: EstadoDelMail;
  texto: string;
  /** Está trabajando: no se puede tocar, pero conserva su color. */
  ocupado: boolean;
  disabled?: boolean;
  "aria-describedby"?: string;
};

/**
 * El único botón grande del formulario, siempre en el mismo lugar. Como cambia bajo el dedo, un toque
 * de más no alcanza al paso siguiente: ni verifica vacío ni confirma el pedido.
 */
export function BotonPaso({ estado, texto, ocupado, disabled, ...props }: BotonPasoProps) {
  const boton = useRef<HTMLButtonElement>(null);
  const anterior = useRef(estado);
  const cambio = useRef(0);
  const sinFoco = useRef(false);
  const { clases, Icono } = PASOS[estado];

  useEffect(() => {
    if (anterior.current !== estado) {
      anterior.current = estado;
      cambio.current = performance.now();
      // La casilla que tenía el foco desapareció.
      sinFoco.current = estado === "verificado" && document.activeElement === document.body;
    }
    // Mientras está ocupado, el botón no lo puede recibir.
    if (ocupado || !sinFoco.current) return;
    sinFoco.current = false;
    if (document.activeElement === document.body) boton.current?.focus();
  }, [estado, ocupado]);

  return (
    <button
      ref={boton}
      type="submit"
      disabled={ocupado || disabled}
      aria-busy={ocupado}
      onClick={(evento) => {
        // Con el teclado, `detail` es 0.
        const recienCambio = performance.now() - cambio.current < DOBLE_TOQUE_MS;
        if (evento.detail > 0 && recienCambio) evento.preventDefault();
        else frenarDobleToque(evento.nativeEvent);
      }}
      className={cn(clases, "sm:w-full disabled:aria-busy:opacity-100")}
      {...props}
    >
      <Icono aria-hidden className="size-5 shrink-0" />
      {texto}
    </button>
  );
}
