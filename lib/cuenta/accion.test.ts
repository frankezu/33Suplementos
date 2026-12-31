import { expect, test } from "vitest";
import { accionDe } from "./accion";

test.each([
  ["pendiente de pago", true, "pagar"],
  ["pendiente de pago", false, null],
  ["pagado", true, "coordinar"],
  ["pagado", false, "coordinar"],
  ["retirado", true, null],
  ["cancelado", true, null],
] as const)("%s, por transferencia %s → %s", (estado, porTransferencia, accion) => {
  expect(accionDe({ estado, porTransferencia })).toBe(accion);
});
