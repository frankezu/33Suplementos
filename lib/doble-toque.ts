/** Lo que se necesita de un `click`. `detail` es 0 si viene del teclado. */
export type Toque = Pick<MouseEvent, "clientX" | "clientY" | "timeStamp" | "detail">;

export const DOBLE_TOQUE_MS = 500;
const DOBLE_TOQUE_PX = 40;

/** El segundo de un doble toque: enseguida y en el mismo lugar de la pantalla que el primero. */
export function esSegundoToque(primero: Toque, segundo: Toque): boolean {
  if (segundo.detail === 0) return false;
  const distancia = Math.hypot(
    segundo.clientX - primero.clientX,
    segundo.clientY - primero.clientY,
  );
  return segundo.timeStamp - primero.timeStamp < DOBLE_TOQUE_MS && distancia < DOBLE_TOQUE_PX;
}
