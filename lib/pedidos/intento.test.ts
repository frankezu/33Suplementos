import { expect, test } from "vitest";
import { checkoutSchema } from "@/lib/validaciones";
import { siguienteIntento } from "./intento";

const cliente = {
  nombre: "Cliente de Prueba",
  mail: "cliente@example.com",
  whatsapp: "5491100000000",
  dni: "12345678",
};
const compra = { items: [{ id: 1, cantidad: 2 }], cliente };

test("reintentar la misma compra conserva el id", () => {
  const primero = siguienteIntento(null, compra);
  expect(siguienteIntento(primero, structuredClone(compra)).id).toBe(primero.id);
});

test.each([
  ["otra cantidad", { ...compra, items: [{ id: 1, cantidad: 3 }] }],
  ["otro dato del cliente", { ...compra, cliente: { ...cliente, whatsapp: "5491111111111" } }],
])("%s → es otra compra, con otro id", (_, otra) => {
  const primero = siguienteIntento(null, compra);
  expect(siguienteIntento(primero, otra).id).not.toBe(primero.id);
});

test("dos personas con la misma compra tienen ids distintos", () => {
  expect(siguienteIntento(null, compra).id).not.toBe(siguienteIntento(null, compra).id);
});

test("el servidor acepta el id", () => {
  const { id } = siguienteIntento(null, compra);
  expect(checkoutSchema.parse({ ...compra, intento: id }).intento).toBe(id);
});
