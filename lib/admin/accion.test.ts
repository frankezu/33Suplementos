import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";

const { leerAdmin, revalidatePath } = vi.hoisted(() => ({
  leerAdmin: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("./sesion", () => ({ leerAdmin }));
vi.mock("next/cache", () => ({ revalidatePath }));

import { conAdmin, ErrorParaMostrar, SIN_SESION } from "./accion";

const esquema = z.object({
  opciones: z.array(
    z.object({ precio: z.number("Escribí el precio.").positive("Tiene que ser mayor que 0.") }),
  ),
});
const valido = { opciones: [{ precio: 1000 }] };

let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  leerAdmin.mockResolvedValue("dueno@example.com");
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

test("sin sesión no ejecuta, aunque los datos estén mal", async () => {
  leerAdmin.mockResolvedValue(null);
  const ejecutar = vi.fn();
  expect(await conAdmin(esquema, "cualquier cosa", ejecutar)).toEqual({
    ok: false,
    error: SIN_SESION,
  });
  expect(ejecutar).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("con datos inválidos devuelve un mensaje por campo, el primero de cada uno", async () => {
  const conDosErrores = z.object({
    opciones: z.array(z.object({ precio: z.string().min(3, "Primero.").regex(/^\d+$/, "Segundo.") })),
  });
  const ejecutar = vi.fn();
  expect(await conAdmin(conDosErrores, { opciones: [{ precio: "a" }] }, ejecutar)).toEqual({
    ok: false,
    error: "Revisá los datos marcados.",
    campos: { "opciones.0.precio": "Primero." },
  });
  expect(ejecutar).not.toHaveBeenCalled();
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("si sale bien, pasa los datos y el mail, y actualiza la tienda", async () => {
  const ejecutar = vi.fn().mockResolvedValue(7);
  expect(await conAdmin(esquema, valido, ejecutar)).toEqual({ ok: true, datos: 7 });
  expect(ejecutar).toHaveBeenCalledExactlyOnceWith(valido, "dueno@example.com");
  expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/", "layout");
});

test("con soloLee devuelve los datos sin actualizar la tienda", async () => {
  expect(await conAdmin(esquema, valido, async () => 7, { soloLee: true })).toEqual({
    ok: true,
    datos: 7,
  });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("con soloLee, el error dice que no se pudo buscar", async () => {
  const falla = async () => {
    throw { code: "57014" };
  };
  expect(await conAdmin(esquema, valido, falla, { soloLee: true })).toEqual({
    ok: false,
    error: "No se pudo buscar. Probá de nuevo.",
  });
});

test("ErrorParaMostrar muestra su mensaje", async () => {
  const resultado = await conAdmin(esquema, valido, async () => {
    throw new ErrorParaMostrar("Este pedido ya cambió.");
  });
  expect(resultado).toEqual({ ok: false, error: "Este pedido ya cambió." });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("otro error muestra un mensaje genérico y registra solo su código", async () => {
  const resultado = await conAdmin(esquema, valido, async () => {
    throw { code: "23505", message: "dueno@example.com repetido" };
  });
  expect(resultado).toEqual({ ok: false, error: "No se pudo guardar. Probá de nuevo." });
  expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "23505");
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("si falla la lectura de la sesión, no lanza", async () => {
  leerAdmin.mockRejectedValue(new TypeError("sin red"));
  expect(await conAdmin(esquema, valido, vi.fn())).toEqual({
    ok: false,
    error: "No se pudo guardar. Probá de nuevo.",
  });
  expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "TypeError");
});
