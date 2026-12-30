/** Cuál de las fotos ocupa la mayor parte del recuadro, según cuánto se corrió la tira. */
export function fotoALaVista(corrido: number, ancho: number, cantidad: number): number {
  if (ancho <= 0) return 0;
  return Math.min(Math.max(Math.round(corrido / ancho), 0), cantidad - 1);
}
