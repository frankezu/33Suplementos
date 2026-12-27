import { describe, expect, test } from "vitest";
import { coincide, leerBusqueda, patronDeNombre } from "./busqueda";

describe("leerBusqueda", () => {
  test.each([
    [" #42 ", { id: 42 }],
    ["42", { id: 42 }],
    ["Gómez", { nombre: "Gómez" }],
    ["  Ana   Paz ", { nombre: "Ana Paz" }],
    ["Gó%mez*", { nombre: "Gómez" }],
  ])("entiende «%s»", (texto, busqueda) => {
    expect(leerBusqueda(texto)).toEqual(busqueda);
  });

  test.each(["", "a", " a ", "#", "0", "4 2", "9".repeat(30), "%%", "*", "a_", "\\\\"])(
    "«%s» no alcanza para buscar",
    (texto) => {
      expect(leerBusqueda(texto)).toBeNull();
    },
  );
});

test.each([
  ["gomez", "%g_m_z%"],
  ["Gómez", "%g_m_z%"],
  ["Núñez", "%____z%"],
  // En la base puede haber más de un espacio seguido.
  ["Ana Paz", "%___%p_z%"],
])("patronDeNombre(%s) deja libre lo que puede llevar tilde", (nombre, patron) => {
  expect(patronDeNombre(nombre)).toBe(patron);
});

test.each([
  ["Martín Gómez", "gomez", true],
  ["Martín Gómez", "TÍN GÓ", true],
  ["Lucía Nuñez", "nunez", true],
  ["Martín Gámez", "gomez", false],
  ["Ana  Paz", "ana paz", true],
  ["Ana Inés Paz", "ana paz", false],
])("coincide(%s, %s) → %s", (nombre, buscado, resultado) => {
  expect(coincide(nombre, buscado)).toBe(resultado);
});
