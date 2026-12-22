import { expect, test } from "vitest";
import { agruparPorCategoria } from "./categorias";
import type { Variante } from "./variante";

const v = (id: number, categoria: string) => ({ id, categoria }) as Variante;

test("agrupa por categoría y conserva el orden", () => {
  const grupos = agruparPorCategoria([v(3, "Creatina"), v(1, "Proteína"), v(4, "Creatina")]);
  expect(grupos).toEqual([
    { nombre: "Creatina", ancla: "creatina", variantes: [v(3, "Creatina"), v(4, "Creatina")] },
    { nombre: "Proteína", ancla: "proteina", variantes: [v(1, "Proteína")] },
  ]);
});

test.each([
  ["Pre-entreno", "pre-entreno"],
  ["Aminoácidos", "aminoacidos"],
  ["Barras y snacks", "barras-y-snacks"],
])("ancla de %s → %s", (nombre, ancla) => {
  expect(agruparPorCategoria([v(1, nombre)])[0].ancla).toBe(ancla);
});

test("sin variantes no hay grupos", () => {
  expect(agruparPorCategoria([])).toEqual([]);
});
