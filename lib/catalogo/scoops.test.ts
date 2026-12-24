import { describe, expect, test } from "vitest";
import { calcularScoops, textoScoops } from "./scoops";

const scoops = (gramos: number | null, gramosScoop: number | null, precioVigente = 21000) =>
  calcularScoops({ gramos, gramosScoop, precioVigente });

describe("calcularScoops", () => {
  test("creatina de 300 g con scoop de 5 g", () => {
    expect(scoops(300, 5, 22000)).toEqual({ cantidad: 60, precio: 367 });
  });

  test("los scoops incompletos no cuentan", () => {
    expect(scoops(1000, 30, 45000)).toEqual({ cantidad: 33, precio: 1364 });
    expect(scoops(285, 10, 35000)).toEqual({ cantidad: 28, precio: 1250 });
  });

  test("scoop con decimales: no pierde uno por redondeo", () => {
    expect(scoops(285, 9.5)?.cantidad).toBe(30);
    expect(scoops(33, 1.1)?.cantidad).toBe(30);
  });

  test("sin gramos o sin scoop → null", () => {
    expect(scoops(null, 5)).toBeNull();
    expect(scoops(300, null)).toBeNull();
  });

  test("no alcanza para un scoop → null", () => expect(scoops(20, 30)).toBeNull());
});

describe("textoScoops", () => {
  test("varios", () => {
    expect(textoScoops({ cantidad: 60, precio: 367 })).toBe("Rinde unos 60 scoops · $367 por scoop");
  });
  test("uno solo", () => {
    expect(textoScoops({ cantidad: 1, precio: 1500 })).toBe("Rinde 1 scoop · $1.500 por scoop");
  });
});
