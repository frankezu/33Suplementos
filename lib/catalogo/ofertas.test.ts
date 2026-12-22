import { expect, test } from "vitest";
import { ofertas } from "./ofertas";
import type { Variante } from "./variante";

const v = (id: number, precio: number, precioOferta: number | null, stock = 5) =>
  ({ id, precio, precioOferta, precioVigente: precioOferta ?? precio, stock }) as Variante;
const ids = (variantes: Variante[]) => variantes.map((x) => x.id);

test("solo las que tienen oferta y stock", () => {
  expect(ids(ofertas([v(1, 100, null), v(2, 100, 90), v(3, 100, 80, 0)], 4))).toEqual([2]);
});

test("primero las de mayor porcentaje de descuento, hasta el máximo", () => {
  const lista = [v(1, 100, 90), v(2, 1000, 950), v(3, 100, 70), v(4, 200, 160)];
  expect(ids(ofertas(lista, 3))).toEqual([3, 4, 1]);
  expect(ids(lista)).toEqual([1, 2, 3, 4]);
});
