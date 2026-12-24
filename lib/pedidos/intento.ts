import type { CheckoutInput } from "@/lib/validaciones";

/** Una compra que se está tratando de confirmar. */
export type Intento = { id: string; contenido: string };

/**
 * Reintentar la misma compra conserva el id, y así el servidor no la guarda dos veces.
 * Si cambia algún producto o dato, es otra compra y lleva otro id.
 */
export function siguienteIntento(
  anterior: Intento | null,
  { items, cliente }: Pick<CheckoutInput, "items" | "cliente">,
): Intento {
  const contenido = JSON.stringify([items, cliente]);
  return anterior?.contenido === contenido ? anterior : { id: uuid(), contenido };
}

/** Como `crypto.randomUUID`, que no existe al probar desde el celular por http. */
function uuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
