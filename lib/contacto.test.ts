import { describe, expect, test } from "vitest";
import {
  abreChat,
  completarNumero,
  linkCorreo,
  linkTelefono,
  telefonoParaEditar,
  textoTelefono,
} from "./contacto";

describe("linkTelefono", () => {
  test.each(["+54 9 11 1234-5678", "5491112345678"])("%j se puede marcar con código de país", (numero) => {
    expect(linkTelefono(numero)).toBe("tel:+5491112345678");
  });

  test.each(["", "  ", "sin número"])("sin número (%j) → null", (numero) => {
    expect(linkTelefono(numero)).toBeNull();
  });
});

describe("textoTelefono", () => {
  test.each([
    ["5491112345678", "+54 9 11 1234-5678"],
    ["5493511234567", "+54 9 351 123-4567"],
    ["5492984123456", "+54 9 2984 12-3456"],
    ["542984123456", "+54 2984 12-3456"],
    ["+54 9 (11) 12345678", "+54 9 11 1234-5678"],
  ])("%j → %j", (numero, texto) => {
    expect(textoTelefono(numero)).toBe(texto);
  });

  test("número que no es argentino → como está escrito, con el + adelante", () => {
    expect(textoTelefono(" 56 9 1234 5678 ")).toBe("+56 9 1234 5678");
    expect(textoTelefono("+56 9 1234 5678")).toBe("+56 9 1234 5678");
  });
});

describe("completarNumero", () => {
  test.each([
    ["1112345678", "5491112345678"],
    ["11 1234-5678", "5491112345678"],
    ["5491112345678", "5491112345678"],
    ["+54 9 11 1234-5678", "+54 9 11 1234-5678"],
    ["", ""],
  ])("completarNumero(%j) → %j", (numero, esperado) => {
    expect(completarNumero(numero)).toBe(esperado);
  });
});

describe("linkCorreo", () => {
  test("correo válido, aunque tenga espacios alrededor", () => {
    expect(linkCorreo(" contacto@ejemplo.test ")).toBe("mailto:contacto@ejemplo.test");
  });

  test.each(["", "contacto", "contacto@", "a@ejemplo.test?bcc=b@ejemplo.test"])(
    "correo que no sirve (%j) → null",
    (correo) => {
      expect(linkCorreo(correo)).toBeNull();
    },
  );
});

// Como lo escribiría el cliente, y que el checkout lo vuelva a aceptar.
test.each([
  ["1112345678", "11 1234-5678"],
  ["5491112345678", "11 1234-5678"],
  ["541112345678", "+54 11 1234-5678"],
  ["59899123456", "+59899123456"],
])("telefonoParaEditar(%s) → %s", (guardado, escrito) => {
  expect(telefonoParaEditar(guardado)).toBe(escrito);
  expect(abreChat(escrito)).toBe(true);
});
