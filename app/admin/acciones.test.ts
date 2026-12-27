import { readdirSync } from "node:fs";
import { beforeEach, expect, test, vi } from "vitest";

const getSupabase = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ getSupabase }));
// Sin cookie: nadie inició sesión.
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import * as pedidos from "@/app/admin/(panel)/pedidos/acciones";
import * as productos from "@/app/admin/(panel)/productos/acciones";
import * as tienda from "@/app/admin/(panel)/tienda/acciones";
import { SIN_SESION } from "@/lib/admin/accion";

// Cada `acciones.ts` del panel va acá.
const MODULOS = {
  "pedidos/acciones.ts": pedidos,
  "productos/acciones.ts": productos,
  "tienda/acciones.ts": tienda,
};

const ACCIONES = Object.entries(MODULOS).flatMap(([archivo, modulo]) =>
  Object.entries(modulo).map(([nombre, accion]) => ({
    nombre: `${archivo} ${nombre}`,
    accion: accion as (entrada: unknown) => Promise<unknown>,
  })),
);

beforeEach(() => vi.clearAllMocks());

test("están todos los archivos de acciones del panel", () => {
  const enLaCarpeta = readdirSync(new URL("./(panel)/", import.meta.url), { recursive: true })
    .map((ruta) => String(ruta).replaceAll("\\", "/"))
    .filter((ruta) => /(^|\/)acciones\.tsx?$/.test(ruta));
  expect(Object.keys(MODULOS).sort()).toEqual(enLaCarpeta.sort());
});

test.each(ACCIONES)("$nombre no hace nada sin sesión", async ({ accion }) => {
  // Un `FormData` sirve de entrada para todas: la sesión se revisa antes de mirarla.
  expect(await accion(new FormData())).toEqual({ ok: false, error: SIN_SESION });
  expect(getSupabase).not.toHaveBeenCalled();
});
