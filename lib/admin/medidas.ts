// Sin `server-only`: lo usan el teléfono, que achica la foto, y el servidor, que la revisa.

export const MAXIMO_BYTES = 3 * 1024 * 1024;

export const FOTO_PESADA = "La foto pesa demasiado. Probá con otra.";

export const FOTO_ILEGIBLE = "No pudimos abrir esa foto. Probá con otra o usá una captura de pantalla.";

/** El tamaño con el lado más largo en `maximo`, sin agrandar ni deformar. */
export function medidas(
  ancho: number,
  alto: number,
  maximo = 1200,
): { ancho: number; alto: number } {
  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  const achicar = (lado: number) => Math.max(1, Math.round(lado * escala));
  return { ancho: achicar(ancho), alto: achicar(alto) };
}
