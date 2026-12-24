import { formatearPesos } from "@/lib/formato";
import type { Variante } from "./variante";

export type Scoops = {
  /** Cuántos scoops enteros rinde el envase. */
  cantidad: number;
  /** Lo que cuesta cada uno, en pesos. */
  precio: number;
};

type Datos = Pick<Variante, "gramos" | "gramosScoop" | "precioVigente">;

/** Null si falta algún dato o el envase no llega a un scoop. */
export function calcularScoops({ gramos, gramosScoop, precioVigente }: Datos): Scoops | null {
  if (gramos === null || gramosScoop === null) return null;
  // Con decimales la división puede dar 29,999…: el margen evita perder un scoop.
  const cantidad = Math.floor(gramos / gramosScoop + 1e-9);
  return cantidad > 0 ? { cantidad, precio: Math.round(precioVigente / cantidad) } : null;
}

export function textoScoops({ cantidad, precio }: Scoops): string {
  const rinde = cantidad === 1 ? "1 scoop" : `unos ${cantidad} scoops`;
  return `Rinde ${rinde} · ${formatearPesos(precio)} por scoop`;
}
