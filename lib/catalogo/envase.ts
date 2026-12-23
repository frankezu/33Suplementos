export type TipoEnvase = "frasco" | "doypack";

/** Cuántas imágenes hay de cada uno en public/envases. */
const CANTIDAD: Record<TipoEnvase, number> = { frasco: 4, doypack: 3 };

export function tipoEnvase(tamano: string | null): TipoEnvase {
  return /doypack|bolsa/i.test(tamano ?? "") ? "doypack" : "frasco";
}

/** Envase en blanco para lo que no tiene foto. `orden` hace rotar los colores. */
export function imagenEnvase(tamano: string | null, orden: number): string {
  const tipo = tipoEnvase(tamano);
  return `/envases/${tipo}-${(orden % CANTIDAD[tipo]) + 1}.webp`;
}

/** Los que tienen la etiqueta clara, donde se lee un texto oscuro. */
const CON_ETIQUETA_CLARA: Record<TipoEnvase, number[]> = { frasco: [1, 2, 4], doypack: [1, 3] };

/** Envase para escribirle el nombre del producto en la etiqueta. */
export function envaseConNombre(tamano: string | null, orden: number) {
  const tipo = tipoEnvase(tamano);
  const numeros = CON_ETIQUETA_CLARA[tipo];
  return { tipo, src: `/envases/${tipo}-${numeros[orden % numeros.length]}.webp` };
}

/** Solo la medida del tamaño: "Doypack 300 g" → "300 g". Null si no tiene número. */
export function medida(tamano: string | null): string | null {
  const partes = tamano?.match(/(\d+(?:[.,]\d+)?)\s*(\p{L}+)/u);
  return partes ? `${partes[1]} ${partes[2]}` : null;
}
