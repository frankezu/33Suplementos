import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { envaseConNombre, imagenEnvase, medida, tipoEnvase } from "./envase";

test.each([
  ["Doypack 300 g", "Creatina", "doypack"],
  ["doypack 1 kg", "Proteína", "doypack"],
  ["Bolsa 2 kg", "Pre-entreno", "doypack"],
  ["1 kg", "Proteína", "frasco"],
  [null, "Proteína", "frasco"],
  ["285 g", "Pre-entreno", "tarro"],
  ["285 g", "Pre entrenos", "tarro"],
  ["300 g", "Creatina", "pote"],
  ["60 cápsulas", "Vitaminas", "frasco"],
])("%j de %s → %s", (tamano, categoria, esperado) => {
  expect(tipoEnvase({ tamano, categoria })).toBe(esperado);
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

const de = (tamano: string, categoria = "Proteína") => ({ tamano, categoria });

test("el color del envase va rotando", () => {
  expect(imagenEnvase(de("1 kg"), 0).src).toBe("/envases/frasco-1.webp");
  expect(imagenEnvase(de("1 kg"), 9).src).toBe("/envases/frasco-2.webp");
  expect(imagenEnvase(de("Doypack 300 g"), 3).src).toBe("/envases/doypack-1.webp");
  expect(imagenEnvase(de("285 g", "Pre-entreno"), 1).src).toBe("/envases/tarro-2.webp");
});

test("todas las imágenes existen", () => {
  const casos = [de("1 kg"), de("Doypack 1 kg"), de("1 kg", "Creatina"), de("1 kg", "Pre-entreno")];
  for (const caso of casos) {
    for (let orden = 0; orden < 9; orden++) {
      expect(existsSync(`public${imagenEnvase(caso, orden).src}`)).toBe(true);
      expect(existsSync(`public${envaseConNombre(caso, orden).src}`)).toBe(true);
    }
  }
});

test("para escribirle el nombre usa solo envases de etiqueta clara", () => {
  const usados = (tamano: string) =>
    [0, 1, 2, 3].map((orden) => envaseConNombre(de(tamano), orden).src);
  expect(usados("1 kg")).not.toContain("/envases/frasco-2.webp");
  expect(usados("Doypack 300 g")).not.toContain("/envases/doypack-2.webp");
  expect(envaseConNombre(de("Doypack 300 g"), 0).tipo).toBe("doypack");
});
