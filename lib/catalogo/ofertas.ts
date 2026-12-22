import type { Variante } from "./variante";

/** Variantes en oferta y con stock, primero las de mayor porcentaje de descuento. */
export function ofertas(variantes: Variante[], maximo: number): Variante[] {
  const proporcion = (v: Variante) => v.precioVigente / v.precio;
  return variantes
    .filter((v) => v.precioOferta !== null && v.stock > 0)
    .sort((a, b) => proporcion(a) - proporcion(b))
    .slice(0, maximo);
}

/** Descuento de la oferta en porcentaje entero. Null si no hay oferta o es menor al 1 %. */
export function porcentajeOferta({ precio, precioOferta }: Variante): number | null {
  if (precioOferta === null) return null;
  return Math.floor(((precio - precioOferta) * 100) / precio) || null;
}
