import { afterEach, expect, test, vi } from "vitest";
import { consultarCuenta } from "./consultar";

afterEach(() => vi.unstubAllGlobals());

const cuenta = { mail: "cliente@example.com", datos: null };

test("devuelve la cuenta, sin usar una respuesta guardada", async () => {
  const fetch = vi.fn(async () => Response.json({ cuenta }));
  vi.stubGlobal("fetch", fetch);
  expect(await consultarCuenta()).toEqual(cuenta);
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    "/api/cuenta",
    expect.objectContaining({ cache: "no-store" }),
  );
});

test.each([
  ["sin cuenta", async () => Response.json({ cuenta: null })],
  ["con una página de error", async () => new Response("<h1>502</h1>", { status: 502 })],
  ["con otro JSON", async () => Response.json({ errorType: "timeout" })],
  ["sin conexión", async () => Promise.reject(new TypeError("Failed to fetch"))],
])("%s da null: se compra con código", async (_, fetch) => {
  vi.stubGlobal("fetch", fetch);
  expect(await consultarCuenta()).toBeNull();
});
