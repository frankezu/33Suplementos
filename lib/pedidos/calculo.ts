import { titulo, type Variante } from "@/lib/catalogo/variante";
import { formatearPesos } from "@/lib/formato";
import type { ItemCarrito } from "@/lib/validaciones";

export type Linea = {
  variante: Variante;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
};

export type ResultadoPedido =
  | { ok: true; lineas: Linea[]; subtotal: number; descuento: number; total: number }
  | { ok: false; idsInvalidos: number[] };

/**
 * Calcula el pedido con los precios y el stock de `variantes` (leídas por el servidor).
 * Un id es inválido si no existe, no está visible o pide más que el stock.
 */
export function calcularPedido(
  items: ItemCarrito[],
  variantes: Variante[],
  descuentoPct: number,
): ResultadoPedido {
  const cantidades = new Map<number, number>();
  for (const { id, cantidad } of items) {
    cantidades.set(id, (cantidades.get(id) ?? 0) + cantidad);
  }

  const porId = new Map(variantes.map((v) => [v.id, v]));
  const lineas: Linea[] = [];
  const idsInvalidos: number[] = [];

  for (const [id, cantidad] of cantidades) {
    const variante = porId.get(id);
    if (!variante?.visible || cantidad > variante.stock) {
      idsInvalidos.push(id);
      continue;
    }
    const precioUnitario = variante.precioVigente;
    lineas.push({ variante, cantidad, precioUnitario, subtotal: precioUnitario * cantidad });
  }

  if (idsInvalidos.length > 0) return { ok: false, idsInvalidos };

  const subtotal = lineas.reduce((suma, linea) => suma + linea.subtotal, 0);
  const descuento = Math.round((subtotal * descuentoPct) / 100);
  return { ok: true, lineas, subtotal, descuento, total: subtotal - descuento };
}

/** Texto de los ítems para leer el pedido de un vistazo en Supabase. */
export function resumenPedido(lineas: Linea[]): string {
  return lineas
    .map((l) => `${titulo(l.variante)} x${l.cantidad} (${formatearPesos(l.precioUnitario)} c/u)`)
    .join("; ");
}
