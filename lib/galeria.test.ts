import { expect, test } from "vitest";
import { fotoALaVista, puntoDeLupa } from "./galeria";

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

test.each([
  [100, 50, "0% 0%"],
  [300, 250, "50% 50%"],
  [500, 450, "100% 100%"],
  [200, 350, "25% 75%"],
  [99, 451, "0% 100%"], // Sobre el borde, el mouse puede quedar apenas afuera.
])("mouse en %i, %i → %s", (x, y, esperado) => {
  expect(puntoDeLupa(x, y, { left: 100, top: 50, width: 400, height: 400 })).toBe(esperado);
});
