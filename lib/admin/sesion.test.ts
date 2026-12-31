import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { rpc, from, leerFila, filtro, distinto, borrar, enviarMail, galletas, redirect } = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
  leerFila: vi.fn(),
  filtro: vi.fn(),
  distinto: vi.fn(),
  borrar: vi.fn(),
  enviarMail: vi.fn(),
  galletas: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  redirect: vi.fn((ruta: string) => {
    throw new Error(`redirect ${ruta}`);
  }),
}));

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
        delete: () => ({
          eq: (columna: string, valor: string) => (filtro(columna, valor), borrar()),
          neq: (columna: string, valor: string) => (
            distinto(columna, valor),
            { select: () => borrar() }
          ),
        }),
      };
    },
  }),
}));
vi.mock("@/lib/mail", () => ({ enviarMail }));
vi.mock("next/headers", () => ({ cookies: async () => galletas }));
vi.mock("next/navigation", () => ({ redirect }));

import {
  cerrarDemasSesiones,
  entrar,
  exigirAdmin,
  leerAdmin,
  mailsAdmin,
  panelActivo,
  pedirCodigo,
  salir,
} from "./sesion";

const sha256 = (texto: string) => createHash("sha256").update(texto).digest("hex");

const TOKEN = "a".repeat(64);
const conCookie = (valor: string) => galletas.get.mockReturnValue({ name: "panel33", value: valor });
const sesion = (mail = "dueno@example.com", venceEnMs = 60_000) =>
  leerFila.mockResolvedValue({
    data: { mail, vence_en: new Date(Date.now() + venceEnMs).toISOString() },
    error: null,
  });

beforeEach(() => {
  vi.resetAllMocks();
  redirect.mockImplementation((ruta: string) => {
    throw new Error(`redirect ${ruta}`);
  });
  rpc.mockResolvedValue({ data: true, error: null });
  borrar.mockResolvedValue({ error: null });
  leerFila.mockResolvedValue({ data: null, error: null });
  vi.stubEnv("ADMIN_MAILS", "dueno@example.com");
  vi.stubEnv("RESEND_API_KEY", "clave-de-prueba");
  vi.stubEnv("MAIL_FROM", "tienda@example.com");
});

afterEach(() => vi.unstubAllEnvs());

describe("quién puede entrar", () => {
  test("ADMIN_MAILS va en minúsculas y sin vacíos", () => {
    vi.stubEnv("ADMIN_MAILS", " Dueno@Example.com, ,otro@example.com,");
    expect(mailsAdmin()).toEqual(["dueno@example.com", "otro@example.com"]);
  });

  test("el panel está activo solo con las tres variables", () => {
    expect(panelActivo()).toBe(true);
    for (const nombre of ["ADMIN_MAILS", "RESEND_API_KEY", "MAIL_FROM"]) {
      vi.stubEnv(nombre, "");
      expect(panelActivo()).toBe(false);
      vi.stubEnv(nombre, "algo@example.com");
    }
  });
});

describe("pedirCodigo", () => {
  test("un mail que no está en la lista no toca la base ni manda nada", async () => {
    await pedirCodigo("otro@example.com");
    expect(rpc).not.toHaveBeenCalled();
    expect(enviarMail).not.toHaveBeenCalled();
  });

  test("manda 8 números y guarda solo el hash", async () => {
    await pedirCodigo(" Dueno@Example.com ");
    const { para, html } = enviarMail.mock.calls[0][0];
    const codigo = html.match(/>(\d{8})</)[1];
    expect(para).toBe("dueno@example.com");
    expect(rpc).toHaveBeenCalledWith("pedir_codigo", {
      p_mail: "dueno@example.com",
      p_codigo_hash: sha256(codigo),
    });
  });

  test("pasado el límite de pedidos, no manda mail", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    await pedirCodigo("dueno@example.com");
    expect(enviarMail).not.toHaveBeenCalled();
  });

  test("si falla la base, lanza solo con el código del error y no manda nada", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "detalle interno" } });
    const error = await pedirCodigo("dueno@example.com").catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "42501" });
    expect(String(error)).not.toContain("detalle interno");
    expect(enviarMail).not.toHaveBeenCalled();
  });
});

describe("entrar", () => {
  test.each(["1234 5678", "12345678", " 12345678 "])("acepta %j", async (codigo) => {
    expect(await entrar("dueno@example.com", codigo)).toBe(true);
    expect(rpc).toHaveBeenCalledWith(
      "usar_codigo",
      expect.objectContaining({ p_mail: "dueno@example.com", p_codigo_hash: sha256("12345678") }),
    );
  });

  test.each(["", "1234567", "123456789", "1234 567a", "12-345678"])(
    "con %j no consulta la base",
    async (codigo) => {
      expect(await entrar("dueno@example.com", codigo)).toBe(false);
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  test("un mail que no está en la lista consulta igual, con un hash que no sirve, y no entra", async () => {
    // La base contesta que sí: aun así no entra.
    expect(await entrar("otro@example.com", "12345678")).toBe(false);
    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc.mock.calls[0][1].p_codigo_hash).not.toBe(sha256("12345678"));
    expect(galletas.set).not.toHaveBeenCalled();
  });

  test("la cookie lleva el token y la base solo su hash", async () => {
    await entrar(" Dueno@Example.com", "12345678");
    const [nombre, token, opciones] = galletas.set.mock.calls[0];
    const { p_token_hash } = rpc.mock.calls[0][1];
    expect(nombre).toBe("panel33");
    expect(token).not.toBe(p_token_hash);
    expect(p_token_hash).toBe(sha256(token));
    expect(opciones).toEqual({
      httpOnly: true,
      sameSite: "lax",
      path: "/admin",
      maxAge: 30 * 24 * 60 * 60,
      secure: false,
    });
  });

  test("en producción la cookie es secure", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await entrar("dueno@example.com", "12345678");
    expect(galletas.set.mock.calls[0][2]).toMatchObject({ secure: true });
  });

  test("si falla la base, lanza con el código y no deja cookie", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501", message: "detalle interno" } });
    await expect(entrar("dueno@example.com", "12345678")).rejects.toMatchObject({ code: "42501" });
    expect(galletas.set).not.toHaveBeenCalled();
  });

  // Así llega de supabase-js cuando no hay red.
  test("sin conexión, el error lo dice", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "", message: "TypeError: fetch failed" } });
    await expect(entrar("dueno@example.com", "12345678")).rejects.toMatchObject({
      code: "sin conexión",
    });
  });

  test("con un código que no sirve no deja cookie", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect(await entrar("dueno@example.com", "12345678")).toBe(false);
    expect(galletas.set).not.toHaveBeenCalled();
  });
});

describe("leerAdmin", () => {
  test("con la sesión vigente da el mail, buscando por el hash", async () => {
    conCookie(TOKEN);
    sesion();
    expect(await leerAdmin()).toBe("dueno@example.com");
    expect(from).toHaveBeenCalledWith("admin_sesiones");
    expect(filtro).toHaveBeenCalledExactlyOnceWith("token_hash", sha256(TOKEN));
  });

  test("sin cookie da null y no consulta", async () => {
    expect(await leerAdmin()).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  test("con una cookie que no tiene forma de token no consulta", async () => {
    conCookie("cualquier cosa");
    expect(await leerAdmin()).toBeNull();
    expect(from).not.toHaveBeenCalled();
  });

  test("sin fila, con la sesión vencida o con un mail que ya no está, da null", async () => {
    conCookie(TOKEN);
    expect(await leerAdmin()).toBeNull();
    sesion("dueno@example.com", -1000);
    expect(await leerAdmin()).toBeNull();
    sesion("sacado@example.com");
    expect(await leerAdmin()).toBeNull();
  });

  test("si falla la base, lanza", async () => {
    conCookie(TOKEN);
    leerFila.mockResolvedValue({ data: null, error: { code: "57014" } });
    await expect(leerAdmin()).rejects.toMatchObject({ code: "57014" });
  });

  test("exigirAdmin da el mail o manda a la pantalla de ingreso", async () => {
    await expect(exigirAdmin()).rejects.toThrow("redirect /admin/entrar");
    conCookie(TOKEN);
    sesion();
    expect(await exigirAdmin()).toBe("dueno@example.com");
  });
});

describe("salir", () => {
  test("borra la fila y la cookie, con el mismo path", async () => {
    conCookie(TOKEN);
    await salir();
    expect(filtro).toHaveBeenCalledExactlyOnceWith("token_hash", sha256(TOKEN));
    expect(borrar).toHaveBeenCalledOnce();
    expect(galletas.delete).toHaveBeenCalledExactlyOnceWith({ name: "panel33", path: "/admin" });
  });

  test("si la base falla, la cookie se borra igual y avisa", async () => {
    conCookie(TOKEN);
    borrar.mockResolvedValue({ error: { code: "57014" } });
    await expect(salir()).rejects.toMatchObject({ code: "57014" });
    expect(galletas.delete).toHaveBeenCalledOnce();
  });
});

describe("cerrarDemasSesiones", () => {
  const vence = (enMs: number) => ({ vence_en: new Date(Date.now() + enMs).toISOString() });

  test("cierra todas menos la de este equipo y cuenta solo las vigentes", async () => {
    conCookie(TOKEN);
    borrar.mockResolvedValue({ data: [vence(60_000), vence(-60_000)], error: null });
    expect(await cerrarDemasSesiones()).toBe(1);
    expect(from).toHaveBeenCalledExactlyOnceWith("admin_sesiones");
    expect(distinto).toHaveBeenCalledExactlyOnceWith("token_hash", sha256(TOKEN));
    expect(galletas.delete).not.toHaveBeenCalled();
  });

  test.each([undefined, "cualquier cosa"])("con la cookie en %j no borra nada", async (valor) => {
    if (valor) conCookie(valor);
    await expect(cerrarDemasSesiones()).rejects.toMatchObject({ code: "sin sesión" });
    expect(borrar).not.toHaveBeenCalled();
  });

  test("si falla la base, lanza con el código", async () => {
    conCookie(TOKEN);
    borrar.mockResolvedValue({ data: null, error: { code: "57014", message: "detalle interno" } });
    await expect(cerrarDemasSesiones()).rejects.toMatchObject({ code: "57014" });
  });
});
