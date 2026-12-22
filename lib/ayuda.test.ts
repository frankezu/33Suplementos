import { describe, expect, test } from "vitest";
import { preguntasFrecuentes } from "./ayuda";

const config = {
  descuentoTransferencia: 10,
  lugarRetiro: "Gimnasio de prueba",
  direccionRetiro: "Calle Falsa 123",
};

const texto = (datos: typeof config) =>
  preguntasFrecuentes(datos)
    .map((p) => p.respuesta)
    .join("\n");

describe("preguntasFrecuentes", () => {
  test("usa el descuento, el lugar y la dirección de la config", () => {
    expect(texto(config)).toContain("10 % de descuento");
    expect(texto(config)).toContain("Gimnasio de prueba, Calle Falsa 123");
  });

  test("sin descuento → no lo menciona", () => {
    expect(texto({ ...config, descuentoTransferencia: 0 })).not.toContain("descuento");
  });

  test("sin lugar ni dirección → no quedan huecos en el texto", () => {
    const vacio = texto({ ...config, lugarRetiro: "", direccionRetiro: "" });
    expect(vacio).toContain("en el gimnasio.");
    expect(vacio).not.toMatch(/ ,|, ?\.|en \./);
  });
});
