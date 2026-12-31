import { expect, test } from "vitest";
import { seguirScroll } from "./bajando";

/** Recorre las posiciones una por una, como llegan los eventos de scroll. */
const bajandoAlFinal = (posiciones: number[], inicio = 0, bajando = false) =>
  posiciones.reduce(seguirScroll, { bajando, giro: inicio }).bajando;

test.each([
  ["baja más de 8 px", [200, 209], 200, true],
  ["baja solo 8 px", [208], 200, false],
  ["baja de a poco", [203, 206, 209], 200, true],
  ["sube más de 8 px", [400, 391], 200, false],
  ["tiembla al bajar", [400, 395, 397, 392], 200, true],
  ["tiembla al subir", [400, 300, 305, 301, 308], 200, false],
  ["mide la subida desde lo más bajo", [300, 400, 391], 200, false],
  ["mide la bajada desde lo más alto", [400, 300, 200, 209], 200, true],
  ["cerca de arriba, aunque venga bajando", [79], 0, false],
  ["a los 80 px ya puede esconderse", [80], 0, true],
  ["rebote de iPhone arriba", [400, -30], 200, false],
])("%s", (_, posiciones, inicio, esperado) => {
  expect(bajandoAlFinal(posiciones, inicio)).toBe(esperado);
});

test.each([
  ["baja un poco", [50], true],
  ["baja mucho", [50, 300], true],
  ["sube después de bajar", [300, 291], false],
  ["vuelve arriba de un salto", [400, 0], false],
  ["rebote de iPhone sin haber bajado", [-30, 0], true],
])("recién entra y %s", (_, posiciones, esperado) => {
  expect(bajandoAlFinal(posiciones, 0, true)).toBe(esperado);
});
