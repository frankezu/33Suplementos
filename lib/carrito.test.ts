import { describe, expect, test } from "vitest";
import {
  agregar,
  cambiarCantidad,
  cantidadTotal,
  leerCarrito,
  quitar,
  textoCantidad,
} from "./carrito";

const carrito = [
  { id: 1, cantidad: 2 },
  { id: 5, cantidad: 1 },
];

describe("agregar", () => {
  test("agregar suma si ya existe", () => {
    expect(agregar(carrito, 1)).toEqual([
      { id: 1, cantidad: 3 },
      { id: 5, cantidad: 1 },
    ]);
  });

  test("agrega al final si es nuevo, con la cantidad pedida", () => {
    expect(agregar(carrito, 7, 3)).toEqual([...carrito, { id: 7, cantidad: 3 }]);
  });

  test("tope 99", () => {
    expect(agregar([{ id: 1, cantidad: 98 }], 1, 5)).toEqual([{ id: 1, cantidad: 99 }]);
    expect(agregar([], 1, 150)).toEqual([{ id: 1, cantidad: 99 }]);
  });

  test("no modifica el carrito original", () => {
    const original = structuredClone(carrito);
    agregar(carrito, 1);
    cambiarCantidad(carrito, 1, 9);
    quitar(carrito, 1);
    expect(carrito).toEqual(original);
  });
});

describe("cambiarCantidad", () => {
  test("cambia solo ese ítem", () => {
    expect(cambiarCantidad(carrito, 5, 4)).toEqual([
      { id: 1, cantidad: 2 },
      { id: 5, cantidad: 4 },
    ]);
  });

  test("cambiarCantidad 0 quita", () => {
    expect(cambiarCantidad(carrito, 1, 0)).toEqual([{ id: 5, cantidad: 1 }]);
  });

  test("tope 99", () => {
    expect(cambiarCantidad(carrito, 1, 100)[0]).toEqual({ id: 1, cantidad: 99 });
  });
});

test("quitar saca el ítem", () => {
  expect(quitar(carrito, 1)).toEqual([{ id: 5, cantidad: 1 }]);
});

test("cantidadTotal suma las unidades", () => {
  expect(cantidadTotal(carrito)).toBe(3);
  expect(cantidadTotal([])).toBe(0);
});

test.each([
  [0, "0 productos"],
  [1, "1 producto"],
  [2, "2 productos"],
])("textoCantidad(%i) → %s", (cantidad, texto) => {
  expect(textoCantidad(cantidad)).toBe(texto);
});

describe("leerCarrito", () => {
  test("lee lo guardado", () => {
    expect(leerCarrito(JSON.stringify(carrito))).toEqual(carrito);
  });

  test.each([null, "", "{roto", "null", "{}", '"texto"', "3"])("%j → carrito vacío", (texto) => {
    expect(leerCarrito(texto)).toEqual([]);
  });

  test("descarta ítems inválidos y conserva los buenos", () => {
    const guardado = [
      { id: 1, cantidad: 2 },
      { id: "2", cantidad: 1 },
      { id: 3, cantidad: 0 },
      { id: 4, cantidad: 1.5 },
      { id: 5, cantidad: 100 },
      null,
    ];
    expect(leerCarrito(JSON.stringify(guardado))).toEqual([{ id: 1, cantidad: 2 }]);
  });
});
