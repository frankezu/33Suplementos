import { afterEach, beforeEach, expect, test, vi } from "vitest";

const { rpc, encabezados } = vi.hoisted(() => ({
  rpc: vi.fn(),
  encabezados: { actuales: {} as Record<string, string> },
}));
vi.mock("@/lib/supabase", () => ({ getSupabase: () => ({ rpc }) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers(encabezados.actuales) }));

import { conexion, permitir, redDe } from "./limites";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("SUPABASE_SECRET_KEY", "clave-de-prueba");
  encabezados.actuales = {};
  rpc.mockResolvedValue({ data: true, error: null });
});
afterEach(() => vi.unstubAllEnvs());

// En IPv6 cada casa tiene millones de direcciones: cuenta la red (los primeros 4 grupos).
test.each([
  ["203.0.113.7", "203.0.113.7"],
  ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2"],
  ["2001:db8::1", "2001:db8:0:0"],
  ["2001:0DB8:0001:0002::1", "2001:db8:1:2"],
  ["::ffff:203.0.113.7", "203.0.113.7"],
  ["::1", "0:0:0:0"],
])("redDe(%s)", (ip, red) => expect(redDe(ip)).toBe(red));

test("conexion usa el encabezado que pone Netlify, no el que puede inventar cualquiera", async () => {
  encabezados.actuales = {
    "x-forwarded-for": "198.51.100.1",
    "x-nf-client-connection-ip": "2001:db8:1:2:3:4:5:6",
  };
  expect(await conexion()).toBe("2001:db8:1:2");
});

test("sin el dato de la conexión usa una clave común, no deja pasar sin límite", async () => {
  encabezados.actuales = { "x-forwarded-for": "198.51.100.1" };
  expect(await conexion()).toBe("desconocida");
});

test("la clave dice qué se cuenta, pero no a quién", async () => {
  expect(await permitir("pedido", "cliente@example.com", 5, 1440)).toBe(true);
  const [funcion, { p_clave, ...topes }] = rpc.mock.calls[0];
  expect(funcion).toBe("permitir");
  expect(topes).toEqual({ p_tope: 5, p_minutos: 1440 });
  expect(p_clave).toMatch(/^pedido:[0-9a-f]{64}$/);

  // La misma persona da la misma clave; otra persona u otra clave secreta, no.
  await permitir("pedido", "cliente@example.com", 5, 1440);
  expect(rpc.mock.calls[1][1].p_clave).toBe(p_clave);
  await permitir("pedido", "otro@example.com", 5, 1440);
  expect(rpc.mock.calls[2][1].p_clave).not.toBe(p_clave);
  vi.stubEnv("SUPABASE_SECRET_KEY", "otra-clave");
  await permitir("pedido", "cliente@example.com", 5, 1440);
  expect(rpc.mock.calls[3][1].p_clave).not.toBe(p_clave);
});

test("pasado el tope, no deja", async () => {
  rpc.mockResolvedValue({ data: false, error: null });
  expect(await permitir("codigo", "203.0.113.7", 20, 60)).toBe(false);
});

test("si falla la base, lanza: no deja pasar", async () => {
  rpc.mockResolvedValue({ data: null, error: { code: "57014", message: "detalle interno" } });
  const error = await permitir("codigo", "203.0.113.7", 20, 60).catch((e: unknown) => e);
  expect(error).toMatchObject({ code: "57014" });
  expect(String(error)).not.toContain("detalle interno");
});
