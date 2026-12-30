import { expect, test } from "vitest";
import { fotoALaVista } from "./galeria";

test.each([
  [0, 390, 3, 0],
  [194, 390, 3, 0],
  [196, 390, 3, 1],
  [780, 390, 3, 2],
  [-40, 390, 3, 0], // El rebote del iPhone en el borde.
  [900, 390, 3, 2],
  [0, 0, 3, 0], // Todavía sin medida.
])("corrido %i de %i, con %i fotos → %i", (corrido, ancho, cantidad, esperada) => {
  expect(fotoALaVista(corrido, ancho, cantidad)).toBe(esperada);
});
