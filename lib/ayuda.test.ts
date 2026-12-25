import { describe, expect, test } from "vitest";
import { bajadaProductos, preguntasFrecuentes } from "./ayuda";

const config = {
  descuentoTransferencia: 10,
  lugarRetiro: "Gimnasio de prueba",
  direccionRetiro: "Calle Falsa 123",
};

const texto = (datos: typeof config) =>
  preguntasFrecuentes(datos)
    .map((p) => p.respuesta)
    .join("\n");

test("bajadaProductos dice dónde se retira y cómo se paga", () => {
  expect(bajadaProductos({ descuentoTransferencia: 10 })).toBe(
    "Retirás mañana en [Allen](lugar). Pagás por transferencia con **10 % de descuento**.",
  );
  expect(bajadaProductos({ descuentoTransferencia: 0 })).toBe(
    "Retirás mañana en [Allen](lugar). Pagás por transferencia.",
  );
});

describe("preguntasFrecuentes", () => {
  test("cada respuesta destaca algo, y toda negrita que abre cierra", () => {
    for (const { respuesta } of preguntasFrecuentes(config)) {
      expect(respuesta).toMatch(/\*\*|\]\(/);
      expect(respuesta).toMatch(/^[^*]*(\*\*[^*]+\*\*[^*]*)*$/);
    }
  });

  test("el lugar y cada mención de WhatsApp son links", () => {
    expect(texto(config)).toContain("[en Gimnasio de prueba, Calle Falsa 123](lugar)");
    expect(texto(config).replace(/\[[^\]]+\]\(whatsapp\)/g, "")).not.toContain("WhatsApp");
  });

  test("usa el descuento, el lugar y la dirección de la config", () => {
    expect(texto(config)).toContain("10 % de descuento");
    expect(texto(config)).toContain("Gimnasio de prueba, Calle Falsa 123");
  });

  test("sin descuento → no lo menciona", () => {
    expect(texto({ ...config, descuentoTransferencia: 0 })).not.toContain("descuento");
  });

  test("sin lugar ni dirección → no quedan huecos en el texto", () => {
    const vacio = texto({ ...config, lugarRetiro: "", direccionRetiro: "" });
    expect(vacio).toContain("[en el gimnasio](lugar).");
    expect(vacio).not.toMatch(/ ,|, ?[\].]|en ?[\].]/);
  });
});
