import { expect, test } from "vitest";
import { leerUltimoPedido } from "./ultimo";

const pedido = {
  pedidoId: 12,
  total: 63000,
  descuento: 7000,
  alias: "alias.de.prueba",
  cvu: "",
  titular: "",
  direccionRetiro: "",
  horarioRetiro: "",
  whatsappTienda: "",
};

test("lee el último pedido guardado", () => {
  expect(leerUltimoPedido(JSON.stringify(pedido))).toEqual(pedido);
});

test.each([null, "", "{roto", "null", "3", "{}", '{"pedidoId":"12","total":1}'])(
  "%j → null",
  (texto) => {
    expect(leerUltimoPedido(texto)).toBeNull();
  },
);
