import { expect, test } from "vitest";
import { leerUltimoPedido } from "./ultimo";

const pedido = {
  pedidoId: 12,
  fecha: "2026-12-24T20:22:00.000Z",
  total: 63000,
  descuento: 7000,
  lineas: [{ id: 1, titulo: "Creatina 300 g", cantidad: 2, subtotal: 70000 }],
  alias: "alias.de.prueba",
  cvu: "",
  titular: "",
  direccionRetiro: "",
  lugarRetiro: "",
  whatsappTienda: "",
};

test("lee el último pedido guardado", () => {
  expect(leerUltimoPedido(JSON.stringify(pedido))).toEqual(pedido);
});

test("un pedido guardado antes, sin líneas ni fecha, se lee igual", () => {
  const viejo = JSON.stringify({ ...pedido, lineas: undefined, fecha: undefined });
  expect(leerUltimoPedido(viejo)).toEqual({ ...pedido, lineas: [], fecha: "" });
});

test.each([null, "", "{roto", "null", "3", "{}", '{"pedidoId":"12","total":1}'])(
  "%j → null",
  (texto) => {
    expect(leerUltimoPedido(texto)).toBeNull();
  },
);
