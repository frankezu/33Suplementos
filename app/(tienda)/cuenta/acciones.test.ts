import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const {
  pedirCodigoCliente,
  entrarCliente,
  salirCliente,
  leerCliente,
  renovarCliente,
  cancelarMiPedido,
  enviarMail,
  permitir,
  conexion,
  despues,
} = vi.hoisted(() => ({
  leerCliente: vi.fn(),
  renovarCliente: vi.fn(),
  cancelarMiPedido: vi.fn(),
  enviarMail: vi.fn(),
  /** Lo que se dejó para después de responder. */
  despues: [] as (() => Promise<void>)[],
  pedirCodigoCliente: vi.fn(),
  entrarCliente: vi.fn(),
  salirCliente: vi.fn(),
  permitir: vi.fn(),
  conexion: vi.fn(),
}));
vi.mock("next/server", () => ({
  after: (tarea: () => Promise<void>) => void despues.push(tarea),
}));
vi.mock("@/lib/mail", () => ({ enviarMail }));
vi.mock("@/lib/cuenta/cancelar", () => ({ cancelarMiPedido }));
vi.mock("@/lib/cuenta/sesion", () => ({
  pedirCodigoCliente,
  entrarCliente,
  salirCliente,
  leerCliente,
  renovarCliente,
}));
vi.mock("@/lib/limites", () => ({ permitir, conexion }));

import { cancelarPedido, entrarCuenta, pedirCodigoCuenta, salirCuenta } from "./acciones";

const MAIL = "cliente@example.com";
const DEMASIADOS = "Hubo demasiados intentos desde esta conexión. Probá de nuevo en una hora.";
const errorConCodigo = (code: string) => Object.assign(new Error(MAIL), { code });

let registro: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  registro = vi.spyOn(console, "error").mockImplementation(() => {});
  conexion.mockResolvedValue("203.0.113.7");
  permitir.mockResolvedValue(true);
  pedirCodigoCliente.mockResolvedValue("ok");
  entrarCliente.mockResolvedValue(true);
  leerCliente.mockResolvedValue(MAIL);
  cancelarMiPedido.mockResolvedValue({ id: 12, nombre: "Juan Pérez", total: 60300 });
  despues.length = 0;
  vi.stubEnv("MAIL_AVISO", "tienda@example.com");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("pedirCodigoCuenta", () => {
  test("pide el código con el mail normalizado y cuenta para la conexión", async () => {
    expect(await pedirCodigoCuenta(" Cliente@Example.com ")).toEqual({ ok: true, datos: null });
    expect(pedirCodigoCliente).toHaveBeenCalledExactlyOnceWith(MAIL);
    expect(permitir).toHaveBeenCalledExactlyOnceWith("codigo", "203.0.113.7", 20, 60);
  });

  test.each(["cliente", "", null, 3, { mail: MAIL }])(
    "con %j marca el campo y no pide nada",
    async (mail) => {
      const error = "Escribí un mail válido. Ejemplo: nombre@ejemplo.com";
      expect(await pedirCodigoCuenta(mail)).toEqual({ ok: false, error, campos: { mail: error } });
      expect(permitir).not.toHaveBeenCalled();
      expect(pedirCodigoCliente).not.toHaveBeenCalled();
    },
  );

  // Con `codigo`, la página muestra la casilla: el último que se envió puede servir.
  test("al llegar al tope de la hora lo dice, y deja usar el último", async () => {
    pedirCodigoCliente.mockResolvedValue("hora");
    const error = "Ya te enviamos 3 códigos en la última hora. Usá el último o probá más tarde.";
    expect(await pedirCodigoCuenta(MAIL)).toEqual({ ok: false, error, campos: { codigo: error } });
  });

  test.each([
    ["dia", "Ya te enviamos 10 códigos hoy. Probá mañana o escribinos por WhatsApp."],
    ["total", "No pudimos enviarte el código. Escribinos por WhatsApp y te ayudamos."],
  ])("al llegar al tope %j lo dice", async (tope, error) => {
    pedirCodigoCliente.mockResolvedValue(tope);
    expect(await pedirCodigoCuenta(MAIL)).toEqual({ ok: false, error });
  });

  test("si falla el envío lo dice, y en el registro queda solo el código del error", async () => {
    pedirCodigoCliente.mockRejectedValue(errorConCodigo("rate_limit_exceeded"));
    expect(await pedirCodigoCuenta(MAIL)).toEqual({
      ok: false,
      error: "No pudimos enviarte el código. Escribinos por WhatsApp y te ayudamos.",
    });
    expect(registro.mock.calls).toEqual([["[cuenta]", "rate_limit_exceeded"]]);
  });

  test("con demasiados intentos desde la conexión no pide el código", async () => {
    permitir.mockResolvedValue(false);
    expect(await pedirCodigoCuenta(MAIL)).toEqual({ ok: false, error: DEMASIADOS });
    expect(pedirCodigoCliente).not.toHaveBeenCalled();
  });

  test("si no se puede revisar el tope, no lo pide", async () => {
    permitir.mockRejectedValue(errorConCodigo("57014"));
    expect(await pedirCodigoCuenta(MAIL)).toMatchObject({ ok: false });
    expect(pedirCodigoCliente).not.toHaveBeenCalled();
  });
});

describe("entrarCuenta", () => {
  test("con el código bien entra, sin redirigir", async () => {
    expect(await entrarCuenta(" Cliente@Example.com ", "482 913")).toEqual({
      ok: true,
      datos: null,
    });
    expect(entrarCliente).toHaveBeenCalledExactlyOnceWith(MAIL, "482 913");
    expect(permitir).toHaveBeenCalledExactlyOnceWith("ingreso", "203.0.113.7", 60, 60);
  });

  test("con el código mal lo dice", async () => {
    entrarCliente.mockResolvedValue(false);
    expect(await entrarCuenta(MAIL, "000000")).toEqual({
      ok: false,
      error: "El código no es correcto o ya venció.",
    });
  });

  test.each([
    [MAIL, null],
    [MAIL, "1".repeat(21)],
    ["cliente", "482913"],
  ])("con %j y %j no consulta nada", async (mail, codigo) => {
    expect(await entrarCuenta(mail, codigo)).toEqual({
      ok: false,
      error: "El código no es correcto o ya venció.",
    });
    expect(permitir).not.toHaveBeenCalled();
    expect(entrarCliente).not.toHaveBeenCalled();
  });

  test("con demasiados intentos desde la conexión no prueba el código", async () => {
    permitir.mockResolvedValue(false);
    expect(await entrarCuenta(MAIL, "482913")).toEqual({ ok: false, error: DEMASIADOS });
    expect(entrarCliente).not.toHaveBeenCalled();
  });

  test("si falla la base lo dice", async () => {
    entrarCliente.mockRejectedValue(errorConCodigo("57014"));
    expect(await entrarCuenta(MAIL, "482913")).toEqual({
      ok: false,
      error: "No pudimos comprobar el código. Probá en unos minutos.",
    });
    expect(registro.mock.calls).toEqual([["[cuenta]", "57014"]]);
  });
});

test("salirCuenta no falla aunque falle la base", async () => {
  salirCliente.mockRejectedValue(errorConCodigo("57014"));
  await expect(salirCuenta()).resolves.toBeUndefined();
  expect(registro.mock.calls).toEqual([["[cuenta]", "57014"]]);
});

describe("cancelarPedido", () => {
  const YA_CAMBIO = "Este pedido ya cambió. Actualizá la página para ver cómo quedó.";

  test("cancela con el mail de la sesión y le avisa a la tienda después de responder", async () => {
    expect(await cancelarPedido(12)).toEqual({ ok: true, datos: null });
    expect(cancelarMiPedido).toHaveBeenCalledExactlyOnceWith(MAIL, 12);
    expect(enviarMail).not.toHaveBeenCalled();
    await Promise.all(despues.map((tarea) => tarea()));
    expect(enviarMail).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        para: "tienda@example.com",
        asunto: "Pedido #12 cancelado por el cliente",
      }),
    );
  });

  test.each(["12", 0, -1, 1.5, null, Number.MAX_VALUE])(
    "con %j no llega a la base",
    async (id) => {
      expect(await cancelarPedido(id)).toEqual({ ok: false, error: YA_CAMBIO });
      expect(cancelarMiPedido).not.toHaveBeenCalled();
    },
  );

  test("sin sesión no cancela, aunque el número exista", async () => {
    leerCliente.mockResolvedValue(null);
    expect(await cancelarPedido(12)).toEqual({
      ok: false,
      error: "Tu sesión se cerró. Actualizá la página e ingresá de nuevo.",
    });
    expect(cancelarMiPedido).not.toHaveBeenCalled();
  });

  test("si ya no está pendiente lo dice y no envía el mail", async () => {
    cancelarMiPedido.mockResolvedValue(null);
    expect(await cancelarPedido(12)).toEqual({ ok: false, error: YA_CAMBIO });
    expect(despues).toHaveLength(0);
  });

  test("si falla la base lo dice", async () => {
    cancelarMiPedido.mockRejectedValue(errorConCodigo("57014"));
    expect(await cancelarPedido(12)).toEqual({
      ok: false,
      error: "No pudimos cancelar el pedido. Probá de nuevo en unos minutos.",
    });
    expect(registro.mock.calls).toEqual([["[cuenta]", "57014"]]);
  });

  test("si falla el mail a la tienda, el pedido queda cancelado igual", async () => {
    enviarMail.mockRejectedValue(errorConCodigo("rate_limit_exceeded"));
    expect(await cancelarPedido(12)).toMatchObject({ ok: true });
    await Promise.all(despues.map((tarea) => tarea()));
    expect(registro.mock.calls).toEqual([["[cuenta]", "rate_limit_exceeded"]]);
  });

  test("sin el mail de la tienda cargado, cancela igual y queda en el registro", async () => {
    vi.stubEnv("MAIL_AVISO", "");
    expect(await cancelarPedido(12)).toMatchObject({ ok: true });
    await Promise.all(despues.map((tarea) => tarea()));
    expect(enviarMail).not.toHaveBeenCalled();
    expect(registro).toHaveBeenCalledOnce();
  });
});
