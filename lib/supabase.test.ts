import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("SUPABASE_URL", "https://prueba.supabase.co");
  vi.stubEnv("SUPABASE_SECRET_KEY", "clave-de-prueba");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test.each(["SUPABASE_URL", "SUPABASE_SECRET_KEY"])("sin %s → error que la nombra", async (nombre) => {
  vi.stubEnv(nombre, "");
  const { getSupabase } = await import("./supabase");
  expect(() => getSupabase()).toThrow(nombre);
});

test("crea el cliente una sola vez", async () => {
  const { getSupabase } = await import("./supabase");
  expect(getSupabase()).toBe(getSupabase());
});
