import { describe, expect, test } from "vitest";
import {
  avisoDeCambio,
  avisoFaltantes,
  direccionDeEstado,
  direccionDePedido,
  ESTADOS,
  faltantes,
  leerEstado,
  leerNumero,
  PASOS_PEDIDO,
  textoEstado,
  textoFaltantes,
  type PedidoAdmin,
} from "./estados";

const item = (producto: string, cantidad: number, descontado: number) => ({
  varianteId: 1,
  titulo: `${producto} Chocolate`,
  producto,
  detalle: "Star Nutrition · 1 kg",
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
      [`${tipo}: ${texto} → ${hasta}`, confirmar].filter(Boolean).join(" | "),
    ),
  );
  expect(resumen).toEqual([
    [
      "principal: Marcar pagado → pagado | Confirmar pago",
      "secundario: Marcar pagado y retirado → retirado",
      "cancelar: Cancelar pedido → cancelado | Sí, cancelar",
    ],
    [
      "principal: Marcar retirado → retirado",
      "volver: Volver a pendiente → pendiente de pago",
      "cancelar: Cancelar pedido → cancelado | Sí, cancelar",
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
      { titulo: "Whey Chocolate", producto: "Whey", faltan: 3 },
    ]);
  });
});

describe("avisoFaltantes y textoFaltantes", () => {
  const whey = { titulo: "Whey Chocolate", producto: "Whey" };
  const creatina = { titulo: "Creatina 300 g", producto: "Creatina" };

  test("sin faltantes no hay aviso", () => {
    expect(avisoFaltantes([])).toBeNull();
    expect(textoFaltantes([])).toBeNull();
  });

  test.each([
    [[{ ...whey, faltan: 3 }], "faltaron 3 de Whey Chocolate", "Faltaron 3 de Whey."],
    [[{ ...whey, faltan: 1 }], "faltó 1 de Whey Chocolate", "Faltó 1 de Whey."],
    [
      [
        { ...whey, faltan: 3 },
        { ...creatina, faltan: 1 },
      ],
      "faltaron 3 de Whey Chocolate y 1 de Creatina 300 g",
      "Faltaron 3 de Whey y 1 de Creatina.",
    ],
  ])("dicen qué faltó: el de la lista, corto", (lista, detalle, corto) => {
    expect(avisoFaltantes(lista)).toBe(
      `No alcanzaba el stock: ${detalle}. Revisá cuántos quedan.`,
    );
    expect(textoFaltantes(lista)).toBe(corto);
  });
});

describe("avisoDeCambio", () => {
  test.each([
    [null, "bien", "Pedido #12: pagado."],
    ["enviado", "bien", "Pedido #12: pagado. Le avisamos al cliente por mail."],
    [
      "falló",
      "ojo",
      "Pedido #12: pagado. No se pudo enviar el mail: avisale al cliente por WhatsApp.",
    ],
  ] as const)("con mail %s", (mail, tipo, texto) => {
    expect(avisoDeCambio(12, "pagado", { faltantes: [], mail })).toEqual({ tipo, texto });
  });

  test("si no alcanzaba el stock, también lo dice", () => {
    const cambio = { faltantes: [{ titulo: "Whey", producto: "Whey", faltan: 1 }], mail: null };
    expect(avisoDeCambio(12, "retirado", cambio)).toEqual({
      tipo: "ojo",
      texto:
        "Pedido #12: retirado. No alcanzaba el stock: faltó 1 de Whey. Revisá cuántos quedan.",
    });
  });
});

describe("volver a la pestaña de donde se vino", () => {
  test.each(ESTADOS)("«%s» va y vuelve en la dirección", (estado) => {
    const { searchParams } = new URL(direccionDeEstado(estado), "https://example.com");
    expect(leerEstado(searchParams.get("estado") ?? "pendiente de pago")).toBe(estado);
    const pedido = new URL(direccionDePedido(12, estado), "https://example.com");
    expect(pedido.pathname).toBe("/admin/pedidos/12");
    expect(leerEstado(pedido.searchParams.get("desde"))).toBe(estado);
  });

  test("la dirección de una pestaña y de sus anteriores", () => {
    expect(direccionDeEstado("pendiente de pago")).toBe("/admin");
    expect(direccionDeEstado("pendiente de pago", 12)).toBe("/admin?antes=12");
    expect(direccionDeEstado("pagado", 12)).toBe("/admin?estado=pagado&antes=12");
  });

  test.each(["", "regalado", "Pagado", null, undefined, ["pagado"]])(
    "leerEstado ignora %j",
    (texto) => {
      expect(leerEstado(texto)).toBeUndefined();
    },
  );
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

test.each([
  ["cancelado", true, "cancelado por el cliente"],
  ["cancelado", false, "cancelado por la tienda"],
  ["pagado", false, "pagado"],
] as const)("textoEstado: %s, por el cliente %s → %s", (estado, canceladoPorCliente, texto) => {
  expect(textoEstado({ estado, canceladoPorCliente })).toBe(texto);
});
