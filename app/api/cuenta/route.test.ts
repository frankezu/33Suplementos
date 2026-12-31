import { afterEach, beforeEach, expect, test, vi } from "vitest";

const { leerCliente, renovarCliente, leerDatosDe } = vi.hoisted(() => ({
  leerCliente: vi.fn(),
  renovarCliente: vi.fn(),
  leerDatosDe: vi.fn(),
}));
vi.mock("@/lib/cuenta/sesion", () => ({ leerCliente, renovarCliente }));
vi.mock("@/lib/cuenta/datos", () => ({ leerDatosDe }));

import { GET } from "./route";

const datos = { nombre: "Cliente de Prueba", whatsapp: "11 0000-0000", dni: "12.345.678" };
const errorConCodigo = (code: string) => Object.assign(new Error("dni 12345678"), { code });

let registro: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  registro = vi.spyOn(console, "error").mockImplementation(() => {});
  leerCliente.mockResolvedValue("cliente@example.com");
  leerDatosDe.mockResolvedValue({ mail: "cliente@example.com", ...datos });
});
afterEach(() => vi.restoreAllMocks());

test("devuelve el mail y los datos de la sesión, sin caché", async () => {
  const respuesta = await GET();
  expect(await respuesta.json()).toEqual({ cuenta: { mail: "cliente@example.com", datos } });
  expect(leerDatosDe).toHaveBeenCalledExactlyOnceWith("cliente@example.com");
  expect(respuesta.headers.get("cache-control")).toBe("no-store");
  expect(renovarCliente).toHaveBeenCalledOnce();
});

test("si entró y nunca compró, datos es null", async () => {
  leerDatosDe.mockResolvedValue(null);
  expect(await (await GET()).json()).toEqual({
    cuenta: { mail: "cliente@example.com", datos: null },
  });
});

test("sin sesión, cuenta es null y no busca datos", async () => {
  leerCliente.mockResolvedValue(null);
  const respuesta = await GET();
  expect(await respuesta.json()).toEqual({ cuenta: null });
  expect(respuesta.headers.get("cache-control")).toBe("no-store");
  expect(leerDatosDe).not.toHaveBeenCalled();
  // Es la que borra la marca que quedó.
  expect(renovarCliente).toHaveBeenCalledOnce();
});

test.each([
  ["la sesión", leerCliente],
  ["los datos", leerDatosDe],
])("si falla la base al leer %s, cuenta es null y el registro no lleva datos", async (_, funcion) => {
  funcion.mockRejectedValue(errorConCodigo("57014"));
  expect(await (await GET()).json()).toEqual({ cuenta: null });
  expect(registro.mock.calls).toEqual([["[cuenta]", "57014"]]);
});
