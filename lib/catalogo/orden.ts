// El orden que comparten la tienda y el panel.

/** El lugar de lo que no tiene orden: al final. Con `Infinity`, restar dos daría NaN. */
export const SIN_ORDEN = Number.MAX_SAFE_INTEGER;

/** Compara campo por campo; lo vacío va primero y los números se leen como números. */
export function porTexto<C extends string>(
  a: Record<C, string | null>,
  b: Record<C, string | null>,
  campos: C[],
): number {
  for (const campo of campos) {
    const orden = (a[campo] ?? "").localeCompare(b[campo] ?? "", "es", { numeric: true });
    if (orden !== 0) return orden;
  }
  return 0;
}

type Ordenable = { orden: number | null; nombre: string };

/** Las categorías, por su orden y después por nombre. */
export function porOrden(a: Ordenable, b: Ordenable): number {
  return (a.orden ?? SIN_ORDEN) - (b.orden ?? SIN_ORDEN) || porTexto(a, b, ["nombre"]);
}
