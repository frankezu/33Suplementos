import { expect, test, vi } from "vitest";
import {
  guardarUltimoPedido,
  leerUltimoPedido,
  olvidarUltimoPedido,
  textoUltimoPedido,
} from "./ultimo";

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

// Al volver atrás desde "Mi cuenta", la página de gracias no puede pedir que se transfiera.
test("al cancelar ese pedido se olvida; al cancelar otro, no", () => {
  let guardado: string | null = null;
  vi.stubGlobal("sessionStorage", {
    getItem: () => guardado,
    setItem: (_clave: string, texto: string) => void (guardado = texto),
  });
  guardarUltimoPedido(pedido);
  olvidarUltimoPedido(11);
  expect(leerUltimoPedido(textoUltimoPedido())).toEqual(pedido);
  olvidarUltimoPedido(12);
  expect(leerUltimoPedido(textoUltimoPedido())).toBeNull();
  vi.unstubAllGlobals();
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
