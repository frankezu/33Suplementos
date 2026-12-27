// Sin servidor a propósito: el navegador la usa para no buscar algo que no alcanza.
import { leerNumero } from "@/lib/admin/estados";

export type Busqueda = { id: number } | { nombre: string };

/** Los pedidos que muestra una búsqueda. */
export const MAX_RESULTADOS = 30;

/** Lo escrito en el buscador: "#42" o "42" es un número; dos letras o más, un nombre. */
export function leerBusqueda(texto: string): Busqueda | null {
  // Para la base, estos signos significan "cualquier cosa".
  const limpio = texto.replace(/[%_*\\]/g, "").trim().replace(/\s+/g, " ");
  const id = leerNumero(limpio.replace(/^#/, ""));
  if (id) return { id };
  const letras = limpio.match(/\p{L}/gu)?.length ?? 0;
  return letras >= 2 ? { nombre: limpio } : null;
}

/** Sin tildes, mayúsculas ni espacios de más. */
const simplificar = (texto: string) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").toLowerCase();

/**
 * Lo que se le pide a la base, que distingue las tildes: cada letra que puede llevar una (o ser ñ)
 * queda libre, y entre dos palabras puede haber más de un espacio. Trae nombres de más, que
 * descarta `coincide`.
 */
export function patronDeNombre(nombre: string): string {
  return `%${simplificar(nombre).replace(/[aeioun]/g, "_").replace(/ /g, "%")}%`;
}

export function coincide(nombre: string, buscado: string): boolean {
  return simplificar(nombre).includes(simplificar(buscado));
}
