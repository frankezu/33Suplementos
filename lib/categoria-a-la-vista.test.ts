import { expect, test } from "vitest";
import { categoriaALaVista } from "./categoria-a-la-vista";

const secciones = (proteina: number, creatina: number) => [
  { ancla: "proteina", arriba: proteina },
  { ancla: "creatina", arriba: creatina },
];

test("arriba de todo no hay ninguna", () => {
  expect(categoriaALaVista(secciones(400, 1200))).toBeNull();
  expect(categoriaALaVista([])).toBeNull();
});

test("es la última que llegó al encabezado", () => {
  expect(categoriaALaVista(secciones(180, 900))).toBe("proteina");
  expect(categoriaALaVista(secciones(-700, 300))).toBe("proteina");
  expect(categoriaALaVista(secciones(-700, 180))).toBe("creatina");
  expect(categoriaALaVista(secciones(-2000, -900))).toBe("creatina");
});
