import type { Variante } from "./variante";

/** Frasco alto (proteínas), pote mediano (creatinas), tarro bajo (pre-entrenos) o bolsa. */
export type TipoEnvase = "frasco" | "pote" | "tarro" | "doypack";

/** Lo que define la forma del envase. */
type Datos = Pick<Variante, "tamano" | "categoria">;

/** Imágenes de public/envases: medidas y cuántos colores hay. */
const ENVASES: Record<TipoEnvase, { ancho: number; alto: number; colores: number }> = {
  frasco: { ancho: 351, alto: 600, colores: 8 },
  pote: { ancho: 351, alto: 435, colores: 4 },
  tarro: { ancho: 351, alto: 363, colores: 4 },
  doypack: { ancho: 384, alto: 532, colores: 3 },
};

export function tipoEnvase({ tamano, categoria }: Datos): TipoEnvase {
  if (/doypack|bolsa/i.test(tamano ?? "")) return "doypack";
  if (/pre[-\s]?entren/i.test(categoria)) return "tarro";
  if (/creatina/i.test(categoria)) return "pote";
  return "frasco";
}

/** Envase en blanco para los estantes del inicio. `orden` hace rotar los colores. */
export function imagenEnvase(datos: Datos, orden: number) {
  const tipo = tipoEnvase(datos);
  const { ancho, alto, colores } = ENVASES[tipo];
  return { tipo, ancho, alto, src: `/envases/${tipo}-${(orden % colores) + 1}.webp` };
}
