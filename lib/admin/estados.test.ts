import { describe, expect, test } from "vitest";
import {
  avisoDeCambio,
  avisoFaltantes,
  ESTADOS,
  faltantes,
  leerNumero,
  PASOS_PEDIDO,
  type PedidoAdmin,
} from "./estados";

const item = (titulo: string, cantidad: number, descontado: number) => ({
  varianteId: 1,
  titulo,
  cantidad,
  subtotal: 1000,
  descontado,
});

const pedido = (stockDescontado: boolean, items: PedidoAdmin["items"]) => ({
  stockDescontado,
  items,
});

test("cada estado ofrece sus pasos, con el principal primero", () => {
  const resumen = ESTADOS.map((e) =>
    PASOS_PEDIDO[e].map(({ tipo, texto, hasta, confirmar }) =>
      [`${tipo}: ${texto} → ${hasta}`, confirmar?.pregunta?.(7), confirmar?.boton]
        .filter(Boolean)
        .join(" | "),
    ),
  );
  expect(resumen).toEqual([
    [
      "principal: Marcar pagado → pagado | Confirmar pago",
      "secundario: Pagó y retiró → retirado",
      "cancelar: Cancelar pedido → cancelado | ¿Cancelar el pedido #7? | Sí, cancelar",
    ],
    [
      "principal: Marcar retirado → retirado",
      "volver: Volver a pendiente → pendiente de pago",
      "cancelar: Cancelar pedido → cancelado | ¿Cancelar el pedido #7? | Sí, cancelar",
    ],
    ["volver: Volver a pagado → pagado"],
    ["volver: Volver a pendiente → pendiente de pago"],
  ]);
});

describe("faltantes", () => {
  test("sin el stock descontado no falta nada", () => {
    expect(faltantes(pedido(false, [item("Whey", 5, 0)]))).toEqual([]);
  });

  test("lo que no alcanzó es la cantidad menos lo descontado", () => {
    expect(faltantes(pedido(true, [item("Whey", 5, 2), item("Creatina", 1, 1)]))).toEqual([
      { titulo: "Whey", faltan: 3 },
    ]);
  });
});

describe("avisoFaltantes", () => {
  test("sin faltantes no hay aviso", () => {
    expect(avisoFaltantes([])).toBeNull();
  });

  test.each([
    [[{ titulo: "Whey", faltan: 3 }], "faltaron 3 de Whey"],
    [[{ titulo: "Whey", faltan: 1 }], "faltó 1 de Whey"],
    [
      [
        { titulo: "Whey", faltan: 3 },
        { titulo: "Creatina", faltan: 1 },
      ],
      "faltaron 3 de Whey y 1 de Creatina",
    ],
  ])("dice qué faltó", (lista, detalle) => {
    expect(avisoFaltantes(lista)).toBe(
      `No alcanzaba el stock: ${detalle}. Revisá cuántos quedan.`,
    );
  });
});

test.each([
  [null, "Pedido #12: pagado."],
  ["enviado", "Pedido #12: pagado. Le avisamos al cliente por mail."],
  ["falló", "Pedido #12: pagado. No se pudo mandar el mail: avisale al cliente por WhatsApp."],
] as const)("avisoDeCambio con mail %s", (mail, texto) => {
  expect(avisoDeCambio(12, "pagado", mail)).toBe(texto);
});

describe("leerNumero", () => {
  test("acepta un número entero positivo", () => {
    expect(leerNumero("12")).toBe(12);
  });

  test.each(["", "0", "-1", "1.5", "1e3", " 12", "012", "abc", "9".repeat(30), undefined, ["1", "2"]])(
    "ignora %j",
    (texto) => {
      expect(leerNumero(texto)).toBeUndefined();
    },
  );
});
