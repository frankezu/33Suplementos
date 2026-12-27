import { describe, expect, test } from "vitest";
import { cambioRaro, cvuValido, escribirNumero, leerDecimal, leerPesos } from "./numeros";

test.each([
  ["45000", 45000],
  ["45.000", 45000],
  ["$45.000", 45000],
  ["$ 45.000", 45000],
  [" 45.000 ", 45000],
  ["1.250.000", 1250000],
  ["1.000", 1000],
  ["45,000", null],
  ["45.5", null],
  ["45000,50", null],
  ["45.00", null],
  ["1.00.000", null],
  ["0.500", null],
  ["4 5000", null],
  ["1e5", null],
  ["", null],
  ["$", null],
  ["-5", null],
])("leerPesos(%j) → %j", (texto, esperado) => expect(leerPesos(texto)).toBe(esperado));

test.each([
  ["32,5", 32.5],
  ["32.5", 32.5],
  ["32,25", 32.25],
  [" 30 ", 30],
  ["1.000", null],
  ["1,000", null],
  ["32,", null],
  [",5", null],
  ["-3", null],
  ["30 g", null],
  ["", null],
])("leerDecimal(%j) → %j", (texto, esperado) => expect(leerDecimal(texto)).toBe(esperado));

test.each([
  [45000, 4500, true],
  [45000, 450000, true],
  [45000, 50000, false],
  [45000, 22500, false],
  [45000, 90000, false],
])("cambioRaro(%i, %i) → %s", (antes, despues, raro) =>
  expect(cambioRaro(antes, despues)).toBe(raro),
);

describe("escribirNumero", () => {
  test.each([45000, 1000, 1250000, 30])("lo que escribe de %i se vuelve a leer igual", (n) => {
    expect(leerPesos(escribirNumero(n))).toBe(n);
  });

  test("usa puntos de miles", () => expect(escribirNumero(45000)).toBe("45.000"));
});

test.each([
  ["0000003100012345678907", true],
  ["0110599552000000123456", true],
  ["0000003100012345678908", false],
  // El control del primer bloque.
  ["0000003200012345678907", false],
  ["000000310001234567890", false],
  ["000000310001234567890a", false],
])("cvuValido(%j) → %j", (cvu, esperado) => expect(cvuValido(cvu)).toBe(esperado));
