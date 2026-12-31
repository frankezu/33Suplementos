import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { avisarATodos, conexion, entrar, pedirCodigo, permitir, salir, redirect } = vi.hoisted(() => ({
  conexion: vi.fn(),
  permitir: vi.fn(),
  avisarATodos: vi.fn(),
  entrar: vi.fn(),
  pedirCodigo: vi.fn(),
  salir: vi.fn(),
  redirect: vi.fn(),
}));
// Lo que quedó para después de responder.
const pendientes = vi.hoisted(() => [] as (() => unknown)[]);
vi.mock("@/lib/admin/sesion", () => ({ entrar, pedirCodigo, salir, leerAdmin: vi.fn() }));
vi.mock("@/lib/limites", () => ({ conexion, permitir }));
vi.mock("@/lib/admin/avisar", () => ({ avisarATodos }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7)" }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("next/server", () => ({ after: (tarea: () => unknown) => void pendientes.push(tarea) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { entrarAdmin, pedirCodigoAdmin, salirAdmin } from "./acciones";

const correrPendientes = () => Promise.all(pendientes.map((tarea) => tarea()));
const errorConCodigo = (code: string) => Object.assign(new Error("dueno@example.com"), { code });

let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  pendientes.length = 0;
  conexion.mockResolvedValue("203.0.113.7");
  permitir.mockResolvedValue(true);
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("pedirCodigoAdmin", () => {
  test("con un mail inválido marca el campo y no pide nada", async () => {
    expect(await pedirCodigoAdmin("dueno")).toEqual({
      ok: false,
      error: "Escribí un mail válido.",
      campos: { mail: "Escribí un mail válido." },
    });
    expect(pendientes).toEqual([]);
  });

  test("pide el código con el mail normalizado", async () => {
    pedirCodigo.mockResolvedValue(undefined);
    expect(await pedirCodigoAdmin(" Dueno@Example.com ")).toEqual({ ok: true, datos: null });
    await correrPendientes();
    expect(pedirCodigo).toHaveBeenCalledExactlyOnceWith("dueno@example.com");
  });

  test("responde antes de pedir el código, y un error queda solo en el registro", async () => {
    pedirCodigo.mockRejectedValue(errorConCodigo("validation_error"));
    expect(await pedirCodigoAdmin("dueno@example.com")).toEqual({ ok: true, datos: null });
    expect(pedirCodigo).not.toHaveBeenCalled();
    await correrPendientes();
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "validation_error");
  });

  // Quien sepa el mail de un administrador podría gastar los envíos del día de toda la tienda.
  test("pasado el tope por conexión responde lo mismo y no envía nada", async () => {
    permitir.mockResolvedValue(false);
    expect(await pedirCodigoAdmin("dueno@example.com")).toEqual({ ok: true, datos: null });
    await correrPendientes();
    expect(permitir).toHaveBeenCalledExactlyOnceWith("codigo-panel", "203.0.113.7", 10, 1440);
    expect(pedirCodigo).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "tope de códigos por conexión");
  });

  test("si el envío no contesta, también queda en el registro", async () => {
    vi.useFakeTimers();
    pedirCodigo.mockReturnValue(new Promise(() => {}));
    await pedirCodigoAdmin("dueno@example.com");
    void correrPendientes();
    await vi.advanceTimersByTimeAsync(7999);
    expect(log).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "código sin respuesta");
  });
});

describe("entrarAdmin", () => {
  test("con un código que sirve va al panel", async () => {
    entrar.mockResolvedValue(true);
    await entrarAdmin("dueno@example.com", "1234 5678");
    expect(entrar).toHaveBeenCalledExactlyOnceWith("dueno@example.com", "1234 5678");
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin");
  });

  test("al entrar avisa a todos, después de responder", async () => {
    entrar.mockResolvedValue(true);
    // De verdad, `redirect` corta la acción: el aviso tiene que estar pedido desde antes.
    redirect.mockImplementation(() => expect(pendientes).toHaveLength(1));
    await entrarAdmin("dueno@example.com", "1234 5678");
    expect(avisarATodos).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/admin");
    await correrPendientes();
    expect(avisarATodos).toHaveBeenCalledExactlyOnceWith({
      asunto: "Entraron al panel de 33 Suplementos",
      html: expect.stringMatching(/dueno@example\.com entró el .+, desde un iPhone\./),
    });
  });

  test("con un código que no sirve no avisa", async () => {
    entrar.mockResolvedValue(false);
    await entrarAdmin("dueno@example.com", "1234 5678");
    expect(pendientes).toEqual([]);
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
