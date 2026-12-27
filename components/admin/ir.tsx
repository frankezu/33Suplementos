"use client";

import { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

/**
 * Para las pestañas: la que se toca queda marcada en el momento y lo que se ve sigue ahí hasta que
 * llega lo nuevo. Va en el `onNavigate` del link, así abrirlo en otra pestaña anda como siempre.
 */
export function useIr(actual: string) {
  const router = useRouter();
  const [yendo, iniciar] = useTransition();
  const [destino, setDestino] = useOptimistic(actual);

  function ir(href: string, opciones?: { scroll: boolean }) {
    return (evento: { preventDefault: () => void }) => {
      evento.preventDefault();
      iniciar(() => {
        setDestino(href);
        router.push(href, opciones);
      });
    };
  }

  return { destino, yendo, ir };
}

/**
 * Se tocó, en el encabezado, la pestaña en la que ya se está. Si la dirección no cambia, es la única
 * forma de que lo que está abierto en la página se entere y se cierre.
 */
export const PESTANA_REPETIDA = "panel:pestana-repetida";

/** Mientras está en la página, el contenido del panel se ve más tenue (ver el marco del panel). */
export function MarcaDeEspera() {
  return <span data-espera hidden />;
}

/** Adentro de un link: avisa que ya se tocó y falta que responda el servidor. */
export function Espera() {
  return useLinkStatus().pending && <MarcaDeEspera />;
}
