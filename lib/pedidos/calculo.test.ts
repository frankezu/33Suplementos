import { describe, expect, test } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";
import { calcularPedido, resumenPedido } from "./calculo";

function variante(cambios: Partial<Variante> = {}): Variante {
  return {
    id: 1,
    productoId: 1,
    marca: "Star Nutrition",
    submarca: "Platinum",
    nombre: "Whey Protein",
    categoria: "Proteína",
    ordenCategoria: null,
    sabor: "Chocolate",
    tamano: "1 kg",
    precio: 50000,
    precioOferta: 45000,
    precioVigente: 45000,
    stock: 6,
    visible: true,
    imagen: null,
    fotosExtra: [],
    descripcion: "",
    gramos: null,
    gramosScoop: null,
    ...cambios,
  };
}

const creatina = variante({
  id: 10,
  submarca: null,
  nombre: "Creatina Monohidrato",
  sabor: null,
  tamano: "300 g",
  precio: 25000,
  precioOferta: null,
  precioVigente: 25000,
});

describe("calcularPedido", () => {
  test("suma con precios vigentes y aplica el descuento", () => {
    const pedido = calcularPedido(
      [
        { id: 1, cantidad: 2 },
        { id: 10, cantidad: 1 },
      ],
      [creatina, variante()],
      10,
    );
    expect(pedido).toEqual({
      ok: true,
      lineas: [
        { variante: variante(), cantidad: 2, precioUnitario: 45000, subtotal: 90000 },
        { variante: creatina, cantidad: 1, precioUnitario: 25000, subtotal: 25000 },
      ],
      subtotal: 115000,
      descuento: 11500,
      total: 103500,
    });
  });

  test("descuento 10% sobre 110001 → 11000, total 99001", () => {
    const pedido = calcularPedido(
      [{ id: 1, cantidad: 1 }],
      [variante({ precioVigente: 110001 })],
      10,
    );
    expect(pedido).toMatchObject({ subtotal: 110001, descuento: 11000, total: 99001 });
  });

  test("ids repetidos se suman", () => {
    const pedido = calcularPedido(
      [
        { id: 1, cantidad: 1 },
        { id: 1, cantidad: 2 },
      ],
      [variante()],
      0,
    );
    expect(pedido).toMatchObject({ ok: true, lineas: [{ cantidad: 3 }], total: 135000 });
  });

  test("ids repetidos que juntos superan el stock → inválido", () => {
    const items = [
      { id: 1, cantidad: 4 },
      { id: 1, cantidad: 3 },
    ];
    expect(calcularPedido(items, [variante({ stock: 6 })], 0)).toEqual({
      ok: false,
      idsInvalidos: [1],
    });
  });

  test("cantidad igual al stock → válido", () => {
    expect(calcularPedido([{ id: 1, cantidad: 6 }], [variante({ stock: 6 })], 0).ok).toBe(true);
  });

  test("inexistente, no visible o cantidad > stock → idsInvalidos", () => {
    const pedido = calcularPedido(
      [
        { id: 1, cantidad: 1 },
        { id: 2, cantidad: 1 },
        { id: 3, cantidad: 5 },
        { id: 99, cantidad: 1 },
      ],
      [variante(), variante({ id: 2, visible: false }), variante({ id: 3, stock: 4 })],
      10,
    );
    expect(pedido).toEqual({ ok: false, idsInvalidos: [2, 3, 99] });
  });
});

describe("resumenPedido", () => {
  test("resumenPedido formatea es-AR", () => {
    const pedido = calcularPedido(
      [
        { id: 1, cantidad: 1 },
        { id: 10, cantidad: 2 },
      ],
      [variante(), creatina],
      0,
    );
    if (!pedido.ok) throw new Error("el pedido debería ser válido");
    expect(resumenPedido(pedido.lineas)).toBe(
      "Star Nutrition Platinum Whey Protein Chocolate 1 kg x1 ($45.000 c/u); " +
        "Star Nutrition Creatina Monohidrato 300 g x2 ($25.000 c/u)",
    );
  });
});
