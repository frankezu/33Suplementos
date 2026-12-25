import { expect, test } from "vitest";
import { esSegundoToque } from "./doble-toque";

const primero = { clientX: 100, clientY: 500, timeStamp: 1000, detail: 1 };

test.each([
  ["mismo lugar y rápido", {}, true],
  ["cerca y rápido", { clientX: 110, clientY: 510 }, true],
  ["mismo lugar y tarde", { timeStamp: 1500 }, false],
  ["rápido y lejos", { clientX: 140 }, false],
  ["rápido y lejos, en diagonal", { clientX: 130, clientY: 530 }, false],
  ["teclado", { detail: 0 }, false],
])("%s", (_, cambios, esperado) => {
  expect(esSegundoToque(primero, { ...primero, timeStamp: 1200, ...cambios })).toBe(esperado);
});
