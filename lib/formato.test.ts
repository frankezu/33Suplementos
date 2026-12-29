import { expect, test } from "vitest";
import { formatearDni, formatearFecha, formatearFechaCercana, formatearPesos } from "./formato";

test.each([
  [900, "$900"],
  [4500, "$4.500"],
  [63000, "$63.000"],
  [1250000, "$1.250.000"],
])("formatearPesos(%i) → %s", (monto, texto) => {
  expect(formatearPesos(monto)).toBe(texto);
});

test.each([
  ["12345678", "12.345.678"],
  ["1234567", "1.234.567"],
  ["01234567", "01.234.567"],
])("formatearDni(%j) → %s", (dni, texto) => {
  expect(formatearDni(dni)).toBe(texto);
});

test("la fecha sale en hora argentina, no la del servidor", () => {
  expect(formatearFecha("2026-12-26T02:30:00Z")).toBe("25 dic, 23:30");
});

test("la medianoche es 00 y no 24, con la fecha que manda la base", () => {
  expect(formatearFecha("2026-01-05T03:07:00.123456+00:00")).toBe("5 ene, 00:07");
});

test.each([
  ["2026-12-27T03:00:00Z", "hoy, 00:00"],
  ["2026-12-27T02:30:00Z", "ayer, 23:30"],
  ["2026-12-26T03:00:00Z", "ayer, 00:00"],
  ["2026-12-26T02:59:00Z", "25 dic, 23:59"],
  ["2025-12-27T12:00:00Z", "27 dic, 09:00"],
])("formatearFechaCercana cuenta los días de Argentina: %s → %s", (iso, texto) => {
  expect(formatearFechaCercana(iso, new Date("2026-12-27T12:00:00Z"))).toBe(texto);
});
