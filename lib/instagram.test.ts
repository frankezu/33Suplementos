import { expect, test } from "vitest";
import { linkInstagram } from "./instagram";

test.each([
  "tienda.de_prueba",
  " @tienda.de_prueba ",
  "https://www.instagram.com/tienda.de_prueba/",
  "instagram.com/tienda.de_prueba?igsh=abc",
])("linkInstagram(%j) lleva al perfil", (cuenta) => {
  expect(linkInstagram(cuenta)).toBe("https://www.instagram.com/tienda.de_prueba/");
});

test.each(["", "  ", "@", "dos palabras", "https://ejemplo.test/tienda"])(
  "cuenta que no sirve (%j) → null",
  (cuenta) => {
    expect(linkInstagram(cuenta)).toBeNull();
  },
);
