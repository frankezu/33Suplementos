import { afterEach, expect, test, vi } from "vitest";
import { variableDeEntorno } from "./entorno";

afterEach(() => vi.unstubAllEnvs());

test("da el valor de la variable", () => {
  vi.stubEnv("VARIABLE_DE_PRUEBA", "valor");
  expect(variableDeEntorno("VARIABLE_DE_PRUEBA")).toBe("valor");
});

test("si falta, el error lleva su nombre como código", () => {
  vi.stubEnv("VARIABLE_DE_PRUEBA", "");
  expect(() => variableDeEntorno("VARIABLE_DE_PRUEBA")).toThrow(
    expect.objectContaining({
      code: "VARIABLE_DE_PRUEBA",
      message: "Falta la variable de entorno VARIABLE_DE_PRUEBA",
    }),
  );
});
