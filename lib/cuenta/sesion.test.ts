import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { rpc, from, leerFila, filtro, borrar, cambiar, enviarMail, getConfig, galletas } = vi.hoisted(
  () => ({
    rpc: vi.fn(),
    from: vi.fn(),
    leerFila: vi.fn(),
    filtro: vi.fn(),
    borrar: vi.fn(),
    cambiar: vi.fn(),
    enviarMail: vi.fn(),
    getConfig: vi.fn(),
    galletas: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  }),
);

vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    rpc,
    from: (tabla: string) => {
      from(tabla);
      const lectura = {
        eq: (columna: string, valor: string) => (filtro(columna, valor), lectura),
        maybeSingle: leerFila,
      };
      return {
        select: () => lectura,
        update: (cambios: object) => ({
          eq: (columna: string, valor: string) => (filtro(columna, valor), cambiar(cambios)),
        }),
        delete: () => {
          const borrado = {
            eq: (columna: string, valor: string) => (filtro(columna, valor), borrado),
            then: (bien: () => void, mal: () => void) => borrar().then(bien, mal),
          };
          return borrado;
        },
      };
    },
  }),
}));
vi.mock("@/lib/mail", () => ({ enviarMail }));
vi.mock("@/lib/catalogo", () => ({ getConfig }));
vi.mock("next/headers", () => ({ cookies: async () => galletas }));

import {
  entrarCliente,
  leerCliente,
  pedirCodigoCliente,
  renovarCliente,
  salirCliente,
} from "./sesion";

const sha256 = (texto: string) => createHash("sha256").update(texto).digest("hex");
const DIA_MS = 24 * 60 * 60 * 1000;
const AHORA = Date.parse("2026-12-27T12:00:00Z");
const TOKEN = "a".repeat(64);
const errorDeBase = { code: "57014", message: "detalle interno" };

const conCookie = (valor: string) =>
  galletas.get.mockImplementation((nombre: string) =>
    nombre === "cuenta33" ? { name: nombre, value: valor } : undefined,
  );
const sesion = (dias: number, mail = "cliente@example.com") =>
  leerFila.mockResolvedValue({
    data: { mail, vence_en: new Date(AHORA + dias * DIA_MS).toISOString() },
    error: null,
  });

let registro: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: AHORA, toFake: ["Date"] });
  registro = vi.spyOn(console, "error").mockImplementation(() => {});
  rpc.mockImplementation(async (funcion: string) => ({
    data: funcion === "pedir_codigo_cliente" ? "ok" : true,
    error: null,
  }));
  borrar.mockResolvedValue({ error: null });
  cambiar.mockResolvedValue({ error: null });
  leerFila.mockResolvedValue({ data: null, error: null });
  enviarMail.mockResolvedValue(undefined);
  getConfig.mockResolvedValue({ whatsappTienda: "5491100000000" });
  vi.stubEnv("MAIL_AVISO", "aviso@example.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("pedirCodigoCliente", () => {
  test("envía 6 números al mail normalizado y guarda solo el hash", async () => {
    expect(await pedirCodigoCliente(" Cliente@Example.com ")).toBe("ok");
    const { para, asunto, html } = enviarMail.mock.calls[0][0];
    const [codigo] = asunto.match(/^\d{6}(?= )/);
    expect(para).toBe("cliente@example.com");
    expect(html).toContain("wa.me/5491100000000");
    expect(rpc).toHaveBeenCalledExactlyOnceWith("pedir_codigo_cliente", {
      p_mail: "cliente@example.com",
      p_codigo_hash: sha256(codigo),
      p_tope_total: 40,
    });
  });

  test("si no se puede leer el WhatsApp, el código sale igual, sin ese link", async () => {
    getConfig.mockRejectedValue(new Error("caída"));
    expect(await pedirCodigoCliente("cliente@example.com")).toBe("ok");
    expect(enviarMail.mock.calls[0][0].html).not.toContain("wa.me");
  });

  test.each(["hora", "dia", "total"])("con %j no envía el código y lo devuelve", async (tope) => {
    rpc.mockResolvedValue({ data: tope, error: null });
    expect(await pedirCodigoCliente("cliente@example.com")).toBe(tope);
    for (const [{ para }] of enviarMail.mock.calls) expect(para).not.toBe("cliente@example.com");
  });

  test("al llegar al tope entre todos avisa a la tienda, una vez por día", async () => {
    rpc.mockResolvedValue({ data: "total", error: null });
    await pedirCodigoCliente("cliente@example.com");
    expect(enviarMail).toHaveBeenCalledExactlyOnceWith({
      para: "aviso@example.com",
      asunto: "Se llegó al tope de códigos de hoy",
      html: expect.any(String),
      clave: "tope-codigos-2026-12-27",
    });
    expect(enviarMail.mock.calls[0][0].html).not.toContain("cliente@example.com");
  });

  test("si ese aviso falla, igual devuelve el tope", async () => {
    rpc.mockResolvedValue({ data: "total", error: null });
    enviarMail.mockRejectedValue(Object.assign(new Error("x"), { code: "rate_limit_exceeded" }));
    expect(await pedirCodigoCliente("cliente@example.com")).toBe("total");
    vi.stubEnv("MAIL_AVISO", "");
    expect(await pedirCodigoCliente("cliente@example.com")).toBe("total");
    expect(registro).toHaveBeenCalledWith("[cuenta]", "rate_limit_exceeded");
  });

  test("si falla el envío, lanza", async () => {
    enviarMail.mockRejectedValue(Object.assign(new Error("x"), { code: "rate_limit_exceeded" }));
    await expect(pedirCodigoCliente("cliente@example.com")).rejects.toMatchObject({
      code: "rate_limit_exceeded",
    });
  });

  // Si quedara anotado, contaría para los topes y dejaría sin efecto el código anterior, que sí llegó.
  test("si falla el envío, borra ese código, también si la base no puede", async () => {
    enviarMail.mockRejectedValue(Object.assign(new Error("x"), { code: "rate_limit_exceeded" }));
    await pedirCodigoCliente(" Cliente@Example.com ").catch(() => {});
    expect(from).toHaveBeenCalledExactlyOnceWith("cliente_codigos");
    expect(filtro.mock.calls).toEqual([
      ["mail", "cliente@example.com"],
      ["codigo_hash", rpc.mock.calls[0][1].p_codigo_hash],
    ]);
    expect(borrar).toHaveBeenCalledOnce();

    borrar.mockResolvedValue({ error: errorDeBase });
    await expect(pedirCodigoCliente("cliente@example.com")).rejects.toMatchObject({
      code: "rate_limit_exceeded",
    });
    expect(registro).toHaveBeenCalledWith("[cuenta]", "57014");
  });

  test("si el envío no contesta, el código queda: puede llegar igual", async () => {
    vi.useFakeTimers({ now: AHORA });
    enviarMail.mockReturnValue(new Promise(() => {}));
    const pedido = pedirCodigoCliente("cliente@example.com").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(8000);
    expect(await pedido).toMatchObject({ code: "código sin respuesta" });
    expect(borrar).not.toHaveBeenCalled();
  });

  test.each([
    [{ data: null, error: errorDeBase }, "57014"],
    [{ data: "otra cosa", error: null }, "respuesta inesperada"],
  ])("si la base contesta %j, lanza sin enviar nada", async (respuesta, code) => {
    rpc.mockResolvedValue(respuesta);
    const error = await pedirCodigoCliente("cliente@example.com").catch((e: unknown) => e);
    expect(error).toMatchObject({ code });
    expect(String(error)).not.toContain("detalle interno");
    expect(enviarMail).not.toHaveBeenCalled();
  });
});

describe("entrarCliente", () => {
  test("la cookie es otra que la del panel y llega al checkout", async () => {
    expect(await entrarCliente(" Cliente@Example.com", "482 913")).toBe(true);
    const [nombre, token, opciones] = galletas.set.mock.calls[0];
    expect(nombre).toBe("cuenta33");
    expect(opciones).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 34_560_000,
    });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("usar_codigo_cliente", {
      p_mail: "cliente@example.com",
      p_codigo_hash: sha256("482913"),
      p_token_hash: sha256(token),
    });
  });

  test('hayCuenta33 vale "1", sin mail ni token, y la puede leer la página', async () => {
    await entrarCliente("cliente@example.com", "482913");
    expect(galletas.set).toHaveBeenCalledTimes(2);
    const [nombre, valor, opciones] = galletas.set.mock.calls[1];
    expect([nombre, valor]).toEqual(["hayCuenta33", "1"]);
    expect(opciones).toMatchObject({ httpOnly: false, path: "/", maxAge: 34_560_000 });
  });

  test.each(["", "48291", "4829134", "48291a"])("con %j no consulta la base", async (codigo) => {
    expect(await entrarCliente("cliente@example.com", codigo)).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  test("con un código que no sirve no deja cookies ni cierra la sesión que había", async () => {
    conCookie(TOKEN);
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await entrarCliente("cliente@example.com", "482913")).toBe(false);
    expect(galletas.set).not.toHaveBeenCalled();
    expect(borrar).not.toHaveBeenCalled();
  });

  test("entrar con otro mail borra la sesión anterior de ese equipo", async () => {
    conCookie(TOKEN);
    await entrarCliente("otro@example.com", "482913");
    expect(from).toHaveBeenCalledExactlyOnceWith("cliente_sesiones");
    expect(filtro).toHaveBeenCalledExactlyOnceWith("token_hash", sha256(TOKEN));
    expect(borrar).toHaveBeenCalledOnce();
  });

  test("si no se puede borrar la anterior, entra igual y queda en el registro", async () => {
    conCookie(TOKEN);
    borrar.mockResolvedValue({ error: errorDeBase });
    expect(await entrarCliente("otro@example.com", "482913")).toBe(true);
    expect(registro).toHaveBeenCalledExactlyOnceWith("[cuenta]", "57014");
  });

  test("si falla la base, lanza con el código y no deja cookies", async () => {
    rpc.mockResolvedValue({ data: null, error: errorDeBase });
    await expect(entrarCliente("cliente@example.com", "482913")).rejects.toMatchObject({
      code: "57014",
    });
    expect(galletas.set).not.toHaveBeenCalled();
  });
});

describe("leerCliente", () => {
  test("con la sesión vigente da el mail, buscando por el hash", async () => {
    conCookie(TOKEN);
    sesion(10);
    expect(await leerCliente()).toBe("cliente@example.com");
    expect(from).toHaveBeenCalledWith("cliente_sesiones");
    expect(filtro).toHaveBeenCalledExactlyOnceWith("token_hash", sha256(TOKEN));
  });

  test("sin cookie o con una mal formada da null y no consulta", async () => {
    expect(await leerCliente()).toBeNull();
    conCookie("cualquier cosa");
    expect(await leerCliente()).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  test("la marca hayCuenta33, sola, no inicia sesión", async () => {
    galletas.get.mockImplementation((nombre: string) =>
      nombre === "hayCuenta33" ? { name: nombre, value: "1" } : undefined,
    );
    sesion(10);
    expect(await leerCliente()).toBeNull();
  });

  test("sin fila o vencida da null", async () => {
    conCookie(TOKEN);
    expect(await leerCliente()).toBeNull();
    sesion(-1);
    expect(await leerCliente()).toBeNull();
  });

  test("si falla la base, lanza", async () => {
    conCookie(TOKEN);
    leerFila.mockResolvedValue({ data: null, error: errorDeBase });
    await expect(leerCliente()).rejects.toMatchObject({ code: "57014" });
  });
});

describe("renovarCliente", () => {
  test("con menos de 370 días renueva la base y las dos cookies, con el mismo token", async () => {
    conCookie(TOKEN);
    sesion(369);
    await renovarCliente();
    expect(cambiar).toHaveBeenCalledExactlyOnceWith({
      vence_en: new Date(AHORA + 400 * DIA_MS).toISOString(),
    });
    expect(galletas.set.mock.calls.map(([nombre, valor]) => [nombre, valor])).toEqual([
      ["cuenta33", TOKEN],
      ["hayCuenta33", "1"],
    ]);
    expect(galletas.set.mock.calls[0][2]).toMatchObject({ httpOnly: true, maxAge: 34_560_000 });
  });

  test("recién renovada, no escribe", async () => {
    conCookie(TOKEN);
    sesion(371);
    await renovarCliente();
    expect(cambiar).not.toHaveBeenCalled();
    expect(galletas.set).not.toHaveBeenCalled();
  });

  test("sin sesión no escribe, y borra la marca si quedó", async () => {
    await renovarCliente();
    expect(cambiar).not.toHaveBeenCalled();
    expect(galletas.delete).not.toHaveBeenCalled();
    galletas.get.mockImplementation((nombre: string) => ({
      name: nombre,
      value: nombre === "hayCuenta33" ? "1" : TOKEN,
    }));
    sesion(-1);
    await renovarCliente();
    expect(cambiar).not.toHaveBeenCalled();
    expect(galletas.set).not.toHaveBeenCalled();
    expect(galletas.delete.mock.calls).toEqual([
      [{ name: "cuenta33", path: "/" }],
      [{ name: "hayCuenta33", path: "/" }],
    ]);
  });

  test.each([
    ["leer", () => leerFila.mockResolvedValue({ data: null, error: errorDeBase })],
    ["guardar", () => (sesion(10), cambiar.mockResolvedValue({ error: errorDeBase }))],
  ])("si falla al %s, queda en el registro y no toca las cookies", async (_, fallar) => {
    conCookie(TOKEN);
    fallar();
    await renovarCliente();
    expect(registro).toHaveBeenCalledExactlyOnceWith("[cuenta]", "57014");
    expect(galletas.set).not.toHaveBeenCalled();
    expect(galletas.delete).not.toHaveBeenCalled();
  });
});

describe("salirCliente", () => {
  test("borra la fila y las dos cookies, con el mismo path", async () => {
    conCookie(TOKEN);
    await salirCliente();
    expect(filtro).toHaveBeenCalledExactlyOnceWith("token_hash", sha256(TOKEN));
    expect(borrar).toHaveBeenCalledOnce();
    expect(galletas.delete.mock.calls).toEqual([
      [{ name: "cuenta33", path: "/" }],
      [{ name: "hayCuenta33", path: "/" }],
    ]);
  });

  test("si la base falla, las cookies se borran igual y avisa", async () => {
    conCookie(TOKEN);
    borrar.mockResolvedValue({ error: errorDeBase });
    await expect(salirCliente()).rejects.toMatchObject({ code: "57014" });
    expect(galletas.delete).toHaveBeenCalledTimes(2);
  });

  test("sin sesión no consulta la base", async () => {
    await salirCliente();
    expect(from).not.toHaveBeenCalled();
  });
});
