/** Cuál de las fotos ocupa la mayor parte del recuadro, según cuánto se corrió la tira. */
export function fotoALaVista(corrido: number, ancho: number, cantidad: number): number {
  if (ancho <= 0) return 0;
  return Math.min(Math.max(Math.round(corrido / ancho), 0), cantidad - 1);
}

type Recuadro = { left: number; top: number; width: number; height: number };

/** Hacia dónde se agranda la foto (`transform-origin`), para que lo que se mira quede bajo el mouse. */
export function puntoDeLupa(x: number, y: number, caja: Recuadro): string {
  const lugar = (parte: number, total: number) => Math.min(Math.max((parte / total) * 100, 0), 100);
  return `${lugar(x - caja.left, caja.width)}% ${lugar(y - caja.top, caja.height)}%`;
}
