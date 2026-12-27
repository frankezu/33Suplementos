import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { entrar, pedirCodigo, salir, redirect } = vi.hoisted(() => ({
  entrar: vi.fn(),
  pedirCodigo: vi.fn(),
  salir: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("@/lib/admin/sesion", () => ({ entrar, pedirCodigo, salir, leerAdmin: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { entrarAdmin, pedirCodigoAdmin, salirAdmin } from "./acciones";

const errorConCodigo = (code: string) => Object.assign(new Error("dueno@example.com"), { code });

let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

describe("pedirCodigoAdmin", () => {
  test("con un mail inválido marca el campo y no pide nada", async () => {
    expect(await pedirCodigoAdmin("dueno")).toEqual({
      ok: false,
      error: "Escribí un mail válido.",
      campos: { mail: "Escribí un mail válido." },
    });
    expect(pedirCodigo).not.toHaveBeenCalled();
  });

  test("pide el código con el mail normalizado", async () => {
    expect(await pedirCodigoAdmin(" Dueno@Example.com ")).toEqual({ ok: true, datos: null });
    expect(pedirCodigo).toHaveBeenCalledExactlyOnceWith("dueno@example.com");
  });

  test("si falla la base o el mail, lo dice y registra solo el código", async () => {
    pedirCodigo.mockRejectedValue(errorConCodigo("validation_error"));
    expect(await pedirCodigoAdmin("dueno@example.com")).toEqual({
      ok: false,
      error: "No pudimos enviar el código. Probá en unos minutos.",
    });
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "validation_error");
  });
});

describe("entrarAdmin", () => {
  test("con un código que sirve va al panel", async () => {
    entrar.mockResolvedValue(true);
    await entrarAdmin("dueno@example.com", "1234 5678");
    expect(entrar).toHaveBeenCalledExactlyOnceWith("dueno@example.com", "1234 5678");
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin");
  });

  test.each([false, undefined])("con un código que no sirve no redirige", async (respuesta) => {
    entrar.mockResolvedValue(respuesta);
    expect(await entrarAdmin("dueno@example.com", "1234 5678")).toEqual({
      ok: false,
      error: "El código no es correcto o ya venció.",
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  test("si falla la base, lo dice y no redirige", async () => {
    entrar.mockRejectedValue(errorConCodigo("sin conexión"));
    expect(await entrarAdmin("dueno@example.com", "1234 5678")).toEqual({
      ok: false,
      error: "No pudimos comprobar el código. Probá en unos minutos.",
    });
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "sin conexión");
    expect(redirect).not.toHaveBeenCalled();
  });
});

test("salirAdmin redirige aunque falle la base", async () => {
  salir.mockRejectedValue(errorConCodigo("57014"));
  await salirAdmin();
  expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "57014");
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin/entrar");
});
