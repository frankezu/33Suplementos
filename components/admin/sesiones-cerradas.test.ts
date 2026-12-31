import { expect, test } from "vitest";
import { SIN_SESION, SIN_SESION_CIERRE } from "@/lib/admin/sin-sesion";
import { textoCerradas, textoSinCerrar } from "./sesiones-cerradas";

test.each([
  [0, "No había otras sesiones abiertas."],
  [1, "Se cerró 1 sesión."],
  [3, "Se cerraron 3 sesiones."],
])("con %i sesiones", (cantidad, texto) => expect(textoCerradas(cantidad)).toBe(texto));

test("si cerraron la de este equipo, no habla de guardar ni de lo escrito", () => {
  expect(textoSinCerrar(SIN_SESION)).toBe(SIN_SESION_CIERRE);
  expect(SIN_SESION_CIERRE).not.toMatch(/guardar|escribiste/);
  expect(textoSinCerrar("Otro error.")).toBe("Otro error.");
});
