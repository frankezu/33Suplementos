import { expect, test } from "vitest";
import { formatearFecha, formatearPesos } from "./formato";

test.each([
  [900, "$900"],
  [4500, "$4.500"],
  [63000, "$63.000"],
  [1250000, "$1.250.000"],
])("formatearPesos(%i) → %s", (monto, texto) => {
  expect(formatearPesos(monto)).toBe(texto);
});

test("la fecha sale en hora argentina, no la del servidor", () => {
  expect(formatearFecha("2026-12-26T02:30:00Z")).toBe("25 dic, 23:30");
});

test("la medianoche es 00 y no 24, con la fecha que manda la base", () => {
  expect(formatearFecha("2026-01-05T03:07:00.123456+00:00")).toBe("5 ene, 00:07");
});
