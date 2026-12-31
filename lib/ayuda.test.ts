import { describe, expect, test } from "vitest";
import { PASOS, preguntasFrecuentes } from "./ayuda";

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
  test("cada respuesta destaca algo, y toda negrita que abre cierra", () => {
    for (const { respuesta } of preguntasFrecuentes(config)) {
      expect(respuesta).toMatch(/\*\*|\]\(/);
      expect(respuesta).toMatch(/^[^*]*(\*\*[^*]+\*\*[^*]*)*$/);
    }
  });

  test("el lugar y cada mención de WhatsApp son links", () => {
    expect(texto(config)).toContain("Retirás en [Gimnasio de prueba, Calle Falsa 123](lugar).");
    expect(texto(config).replace(/\[[^\]]+\]\(whatsapp\)/g, "")).not.toContain("WhatsApp");
  });

  test("usa el descuento, el lugar y la dirección de la config", () => {
    expect(texto(config)).toContain("10 % de descuento");
    expect(texto(config)).toContain("Gimnasio de prueba, Calle Falsa 123");
  });

  test("sin descuento → no lo menciona", () => {
    expect(texto({ ...config, descuentoTransferencia: 0 })).not.toContain("descuento");
  });

  test("el efectivo va después de la transferencia y sin destacar", () => {
    const [{ respuesta }] = preguntasFrecuentes(config);
    expect(respuesta).toContain("efectivo al retirar");
    expect(respuesta.indexOf("efectivo")).toBeGreaterThan(respuesta.indexOf("transferencia"));
    expect(respuesta).not.toMatch(/\*\*[^*]*efectivo[^*]*\*\*/);
  });

  test("para comprar se ingresa con un código: nada dice que no hace falta una cuenta", () => {
    const pasos = PASOS.flatMap(({ pasos }) => pasos);
    expect(texto(config) + JSON.stringify(pasos)).not.toContain("sin crear una cuenta");
    // Como mucho, unas 26 letras por renglón.
    for (const { texto } of pasos) for (const renglon of texto) expect(renglon.length).toBeLessThan(28);
  });

  test("quien no anotó los datos para transferir los encuentra en Mi cuenta", () => {
    const pregunta = preguntasFrecuentes(config).find((p) => p.pregunta.includes("no anoté"));
    expect(pregunta?.respuesta).toContain("Mi cuenta");
  });

  test("sin lugar ni dirección → no quedan huecos en el texto", () => {
    const vacio = texto({ ...config, lugarRetiro: "", direccionRetiro: "" });
    expect(vacio).toContain("Retirás en [el gimnasio](lugar).");
    expect(vacio).not.toMatch(/ ,|, ?[\].]|en ?[\].]/);
  });
});
