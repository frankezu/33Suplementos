import { createHash } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { FORMA_TOKEN, hash, leerCodigo, nuevoCodigo, nuevoToken, opcionesDeCookie } from "./codigo";

afterEach(() => vi.unstubAllEnvs());

test("el código tiene la cantidad pedida de números", () => {
  expect(nuevoCodigo(8)).toMatch(/^\d{8}$/);
  expect(nuevoCodigo(6)).toMatch(/^\d{6}$/);
  expect(leerCodigo("482 913", 6)).toBe("482913");
  expect(leerCodigo("482913", 8)).toBeNull();
});

test.each([
  ["1234 5678", "12345678"],
  [" 12345678 ", "12345678"],
  ["1234567", null],
  ["12-345678", null],
  ["", null],
])("leerCodigo(%j)", (texto, esperado) => expect(leerCodigo(texto, 8)).toBe(esperado));

test("el token tiene la forma que se exige al leerlo", () =>
  expect(nuevoToken()).toMatch(FORMA_TOKEN));

test("hash es SHA-256 en hexadecimal", () =>
  expect(hash("12345678")).toBe(createHash("sha256").update("12345678").digest("hex")));

test("la cookie no se puede leer desde la página, y en producción va solo por https", () => {
  const opciones = { httpOnly: true, sameSite: "lax", path: "/ruta", maxAge: 60 };
  expect(opcionesDeCookie("/ruta", 60)).toEqual({ ...opciones, secure: false });
  vi.stubEnv("NODE_ENV", "production");
  expect(opcionesDeCookie("/ruta", 60)).toEqual({ ...opciones, secure: true });
});
