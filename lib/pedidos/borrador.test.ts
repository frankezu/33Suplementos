import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { borrarBorrador, completarBorrador, estadoDelMail, leerBorrador } from "./borrador";

const codigo = { mail: "a@example.com", pedidoEn: 0 };
const minutos = (n: number) => n * 60_000;

test.each([
  ["nada todavía", "a@example.com", null, null, 0, "sin verificar"],
  ["código pedido hace 9 minutos", "a@example.com", null, codigo, 9, "esperando código"],
  ["código pedido hace 11 minutos", "a@example.com", null, codigo, 11, "sin verificar"],
  ["el código era para otro mail", "b@example.com", null, codigo, 1, "sin verificar"],
  ["el código, con mayúsculas y espacios", " A@Example.com ", null, codigo, 1, "esperando código"],
  ["verificado, con mayúsculas y espacios", " A@Example.com ", "a@example.com", null, 0, "verificado"],
  ["verificado y después cambiado", "b@example.com", "a@example.com", null, 0, "sin verificar"],
  ["sin mail escrito", "", null, null, 0, "sin verificar"],
] as const)("estadoDelMail: %s", (_, mail, verificado, codigo, hace, esperado) => {
  expect(estadoDelMail({ mail, verificado, codigo, ahora: minutos(hace) })).toBe(esperado);
});

describe("el borrador", () => {
  let guardado: Map<string, string>;

  beforeEach(() => {
    guardado = new Map();
    vi.stubGlobal("sessionStorage", {
      getItem: (clave: string) => guardado.get(clave) ?? null,
      setItem: (clave: string, texto: string) => void guardado.set(clave, texto),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  test("se completa de a partes y se lee entero", () => {
    completarBorrador({ nombre: "Juan Pérez", whatsapp: "11 1234-5678" });
    completarBorrador({ mail: "a@example.com", codigo });
    expect(leerBorrador()).toEqual({
      nombre: "Juan Pérez",
      mail: "a@example.com",
      whatsapp: "11 1234-5678",
      codigo,
    });
  });

  test("nunca guarda el DNI", () => {
    const conDni = { nombre: "Juan Pérez", dni: "12.345.678" };
    completarBorrador(conDni);
    expect([...guardado.values()].join()).toContain("Juan Pérez");
    expect([...guardado.values()].join()).not.toMatch(/dni|12\.345\.678/);
  });

  test("borrado, no queda nada", () => {
    completarBorrador({ mail: "a@example.com", codigo });
    borrarBorrador();
    expect(leerBorrador()).toBeNull();
    expect([...guardado.values()].join()).not.toContain("example.com");
  });

  test.each([
    "{roto",
    "null",
    "3",
    "{}",
    '{"nombre":1,"mail":"","whatsapp":"","codigo":null}',
    '{"nombre":"","mail":"","whatsapp":"","codigo":{"mail":"a@example.com"}}',
  ])("algo mal guardado o de otra versión da null: %s", (texto) => {
    guardado.set("33s-compra", texto);
    expect(leerBorrador()).toBeNull();
  });
});
