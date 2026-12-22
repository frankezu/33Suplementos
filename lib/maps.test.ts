import { expect, test } from "vitest";
import { linkMaps } from "./maps";

test("linkMaps busca la dirección en Google Maps", () => {
  expect(linkMaps("Dirección de prueba 123, Ciudad & Provincia")).toBe(
    "https://www.google.com/maps/search/?api=1&query=Direcci%C3%B3n%20de%20prueba%20123%2C%20Ciudad%20%26%20Provincia",
  );
});

test.each(["", "   "])("sin dirección (%j) → null", (direccion) => {
  expect(linkMaps(direccion)).toBeNull();
});

test.each([
  "https://maps.app.goo.gl/AbC123",
  "https://www.google.com/maps/place/Lugar+de+prueba",
  "https://maps.google.com/?q=1,2",
])("con un link de Google Maps cargado (%s), usa ese", (link) => {
  expect(linkMaps("Dirección de prueba 123", ` ${link} `)).toBe(link);
  expect(linkMaps("", link)).toBe(link);
});

test.each([
  "",
  "no es un link",
  "javascript:alert(1)",
  "http://maps.app.goo.gl/AbC123",
  "https://maps.app.goo.gl.ejemplo.test/AbC123",
  "https://www.google.com/search?q=maps",
])("si el link no es de Google Maps (%j), busca la dirección", (link) => {
  expect(linkMaps("Prueba 123", link)).toBe(
    "https://www.google.com/maps/search/?api=1&query=Prueba%20123",
  );
});
