/** `arriba`: distancia en px desde el borde de arriba de la pantalla. */
export type Seccion = { ancla: string; arriba: number };

/** Un poco más abajo de donde queda el título al llegar desde un link (`scroll-mt` de la sección). */
const LINEA_PX = 168;

/** La categoría que se está mirando: la última que pasó la línea. Null si no llegó ninguna. */
export function categoriaALaVista(secciones: Seccion[]): string | null {
  return secciones.findLast((s) => s.arriba <= LINEA_PX)?.ancla ?? null;
}
