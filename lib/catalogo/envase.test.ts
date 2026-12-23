import { expect, test } from "vitest";
import { envaseConNombre, imagenEnvase, medida, tipoEnvase } from "./envase";

test.each([
  ["Doypack 300 g", "doypack"],
  ["doypack 1 kg", "doypack"],
  ["Bolsa 2 kg", "doypack"],
  ["1 kg", "frasco"],
  [null, "frasco"],
])("%j → %s", (tamano, esperado) => {
  expect(tipoEnvase(tamano)).toBe(esperado);
});

test.each([
  ["Doypack 300 g", "300 g"],
  ["1 kg", "1 kg"],
  ["2,5kg", "2,5 kg"],
  ["60 cápsulas", "60 cápsulas"],
  ["Único", null],
  [null, null],
])("medida de %j → %j", (tamano, esperado) => {
  expect(medida(tamano)).toBe(esperado);
});

test("el color del envase va rotando y siempre es una imagen que existe", () => {
  expect(imagenEnvase("1 kg", 0)).toBe("/envases/frasco-1.webp");
  expect(imagenEnvase("1 kg", 5)).toBe("/envases/frasco-2.webp");
  expect(imagenEnvase("Doypack 300 g", 3)).toBe("/envases/doypack-1.webp");
});

test("para escribirle el nombre usa solo envases de etiqueta clara", () => {
  const usados = (tamano: string) => [0, 1, 2, 3].map((orden) => envaseConNombre(tamano, orden).src);
  expect(usados("1 kg")).not.toContain("/envases/frasco-3.webp");
  expect(usados("Doypack 300 g")).not.toContain("/envases/doypack-2.webp");
  expect(envaseConNombre("Doypack 300 g", 0).tipo).toBe("doypack");
});
