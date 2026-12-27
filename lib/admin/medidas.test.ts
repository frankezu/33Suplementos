import { describe, expect, test } from "vitest";
import { medidas } from "./medidas";

describe("medidas", () => {
  test.each([
    [4000, 3000, 1200, 900],
    [3000, 4000, 900, 1200],
    [1200, 1200, 1200, 1200],
    // Una foto más chica no se agranda.
    [800, 600, 800, 600],
    // Muy alargada: ningún lado queda en cero.
    [10000, 2, 1200, 1],
  ])("%i × %i queda en %i × %i", (ancho, alto, anchoFinal, altoFinal) => {
    expect(medidas(ancho, alto)).toEqual({ ancho: anchoFinal, alto: altoFinal });
  });
});
