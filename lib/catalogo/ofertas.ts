import type { Variante } from "./variante";

/** Variantes en oferta y con stock, primero las de mayor porcentaje de descuento. */
export function ofertas(variantes: Variante[], maximo: number): Variante[] {
  const proporcion = (v: Variante) => v.precioVigente / v.precio;
  return variantes
    .filter((v) => v.precioOferta !== null && v.stock > 0)
    .sort((a, b) => proporcion(a) - proporcion(b))
    .slice(0, maximo);
}
