import { beforeEach, expect, test, vi } from "vitest";

const { from, select, eq, maybeSingle } = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  maybeSingle: vi.fn(),
}));
vi.mock("@/lib/supabase", () => {
  const consulta = {
    select: (columnas: string) => (select(columnas), consulta),
    eq: (columna: string, valor: string) => (eq(columna, valor), consulta),
    maybeSingle,
  };
  return { getSupabase: () => ({ from: (tabla: string) => (from(tabla), consulta) }) };
});

import { leerDatosDe } from "./datos";

const fila = {
  nombre: "Cliente de Prueba",
  mail: "cliente@example.com",
  whatsapp: "5491100000000",
  dni: "12345678",
};

beforeEach(() => vi.resetAllMocks());

test("trae los datos guardados de ese mail, y solo de ese", async () => {
  maybeSingle.mockResolvedValue({ data: fila, error: null });
  expect(await leerDatosDe("cliente@example.com")).toEqual({
    ...fila,
    whatsapp: "11 0000-0000",
    dni: "12.345.678",
  });
  expect(from).toHaveBeenCalledExactlyOnceWith("clientes");
  expect(eq).toHaveBeenCalledExactlyOnceWith("mail", "cliente@example.com");
});

// Se guardan solo los números: sin el "+", el checkout lo rechazaría al confirmar de nuevo.
test("un número de otro país vuelve con el +", async () => {
  maybeSingle.mockResolvedValue({ data: { ...fila, whatsapp: "59899123456" }, error: null });
  expect(await leerDatosDe("cliente@example.com")).toMatchObject({ whatsapp: "+59899123456" });
});

test("si nunca compró, null", async () => {
  maybeSingle.mockResolvedValue({ data: null, error: null });
  expect(await leerDatosDe("cliente@example.com")).toBeNull();
});

test("si lo guardado no pasa la validación de hoy, null: que lo escriba de nuevo", async () => {
  maybeSingle.mockResolvedValue({ data: { ...fila, dni: "0" }, error: null });
  expect(await leerDatosDe("cliente@example.com")).toBeNull();
});

test("si falla la base, lanza solo con el código del error", async () => {
  maybeSingle.mockResolvedValue({ data: null, error: { code: "57014", message: "dni 12345678" } });
  const error = await leerDatosDe("cliente@example.com").catch((e: unknown) => e);
  expect(error).toMatchObject({ code: "57014" });
  expect(String(error)).not.toContain("12345678");
});
