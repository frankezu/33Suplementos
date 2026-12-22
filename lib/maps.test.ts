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
