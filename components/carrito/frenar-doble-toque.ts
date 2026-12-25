import { DOBLE_TOQUE_MS, esSegundoToque, type Toque } from "@/lib/doble-toque";

/**
 * Para cuando un toque cambia lo que hay bajo el dedo: el segundo de un doble toque caería sobre
 * otra cosa, en cualquier parte de la página. Por eso se frena en `window`, antes que nadie.
 */
export function frenarDobleToque(primero: Toque) {
  function frenar(evento: MouseEvent) {
    if (!esSegundoToque(primero, evento)) return;
    evento.preventDefault();
    evento.stopPropagation();
  }
  window.addEventListener("click", frenar, true);
  setTimeout(() => window.removeEventListener("click", frenar, true), DOBLE_TOQUE_MS);
}
