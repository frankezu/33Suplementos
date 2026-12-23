import type { Variante } from "./variante";

/** Frasco alto (proteínas), pote mediano (creatinas), tarro bajo (pre-entrenos) o bolsa. */
export type TipoEnvase = "frasco" | "pote" | "tarro" | "doypack";

/** Lo que define la forma del envase. */
type Datos = Pick<Variante, "tamano" | "categoria">;

/** Imágenes de public/envases: medidas, cuántos colores hay y cuáles tienen la etiqueta clara. */
const ENVASES: Record<
  TipoEnvase,
  { ancho: number; alto: number; colores: number; claros: number[] }
> = {
  frasco: { ancho: 351, alto: 600, colores: 8, claros: [1, 3, 4, 5, 6, 8] },
  pote: { ancho: 351, alto: 435, colores: 4, claros: [2, 3, 4] },
  tarro: { ancho: 351, alto: 363, colores: 4, claros: [1, 2, 3, 4] },
  doypack: { ancho: 384, alto: 532, colores: 3, claros: [1, 3] },
};

export function tipoEnvase({ tamano, categoria }: Datos): TipoEnvase {
  if (/doypack|bolsa/i.test(tamano ?? "")) return "doypack";
  if (/pre[-\s]?entren/i.test(categoria)) return "tarro";
  if (/creatina/i.test(categoria)) return "pote";
  return "frasco";
}

/** Envase en blanco para lo que no tiene foto. `orden` hace rotar los colores. */
export function imagenEnvase(datos: Datos, orden: number) {
  const tipo = tipoEnvase(datos);
  const { ancho, alto, colores } = ENVASES[tipo];
  return { tipo, ancho, alto, src: `/envases/${tipo}-${(orden % colores) + 1}.webp` };
}

/** Envase para escribirle el nombre del producto: solo los de etiqueta clara, donde se lee. */
export function envaseConNombre(datos: Datos, orden: number) {
  const tipo = tipoEnvase(datos);
  const { claros } = ENVASES[tipo];
  return { tipo, src: `/envases/${tipo}-${claros[orden % claros.length]}.webp` };
}

/** Solo la medida del tamaño: "Doypack 300 g" → "300 g". Null si no tiene número. */
export function medida(tamano: string | null): string | null {
  const partes = tamano?.match(/(\d+(?:[.,]\d+)?)\s*(\p{L}+)/u);
  return partes ? `${partes[1]} ${partes[2]}` : null;
}
