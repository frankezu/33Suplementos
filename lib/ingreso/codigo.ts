import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";

/** 32 bytes en hexadecimal. */
export const FORMA_TOKEN = /^[0-9a-f]{64}$/;

/** En la base van solo los hashes de los códigos y de los tokens. */
export const hash = (texto: string): string => createHash("sha256").update(texto).digest("hex");

export const nuevoToken = (): string => randomBytes(32).toString("hex");

/** En el panel son 8 números. */
export const nuevoCodigo = (largo: 6 | 8): string =>
  String(randomInt(10 ** largo)).padStart(largo, "0");

/** El código sin espacios, o `null` si no son esa cantidad de números. */
export function leerCodigo(texto: string, largo: 6 | 8): string | null {
  const numeros = texto.replace(/\s/g, "");
  return numeros.length === largo && /^\d+$/.test(numeros) ? numeros : null;
}

export const opcionesDeCookie = (ruta: string, segundos: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  path: ruta,
  maxAge: segundos,
  secure: process.env.NODE_ENV === "production",
});
