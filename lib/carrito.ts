import type { ItemCarrito } from "@/lib/validaciones";

const MAXIMO = 99;

const limitar = (cantidad: number) => Math.min(cantidad, MAXIMO);

export function agregar(c: ItemCarrito[], id: number, cantidad = 1): ItemCarrito[] {
  const actual = c.find((item) => item.id === id);
  if (actual) return cambiarCantidad(c, id, actual.cantidad + cantidad);
  return [...c, { id, cantidad: limitar(cantidad) }];
}

export function quitar(c: ItemCarrito[], id: number): ItemCarrito[] {
  return c.filter((item) => item.id !== id);
}

/** Con 0 quita el ítem. */
export function cambiarCantidad(c: ItemCarrito[], id: number, cantidad: number): ItemCarrito[] {
  if (cantidad <= 0) return quitar(c, id);
  return c.map((item) => (item.id === id ? { id, cantidad: limitar(cantidad) } : item));
}

export function cantidadTotal(c: ItemCarrito[]): number {
  return c.reduce((suma, item) => suma + item.cantidad, 0);
}

/** "1 producto", "2 productos". */
export function textoCantidad(cantidad: number): string {
  return cantidad === 1 ? "1 producto" : `${cantidad} productos`;
}

function esItem(valor: unknown): valor is ItemCarrito {
  if (typeof valor !== "object" || valor === null) return false;
  const { id, cantidad } = valor as Record<string, unknown>;
  return (
    Number.isInteger(id) &&
    Number.isInteger(cantidad) &&
    (cantidad as number) >= 1 &&
    (cantidad as number) <= MAXIMO
  );
}

/** Lee el carrito guardado en el navegador. Si está corrupto, arranca vacío. */
export function leerCarrito(texto: string | null): ItemCarrito[] {
  try {
    const guardado: unknown = JSON.parse(texto ?? "[]");
    return Array.isArray(guardado) ? guardado.filter(esItem) : [];
  } catch {
    return [];
  }
}
