import { redirect } from "next/navigation";
import { expect, test } from "vitest";
import { llamar } from "./llamar";

test("devuelve lo que responde la acción", async () => {
  const resultado = { ok: false as const, error: "Este pedido ya cambió." };
  expect(await llamar(async () => resultado)).toBe(resultado);
});

test("sin conexión devuelve un error en vez de lanzar", async () => {
  expect(
    await llamar(async () => {
      throw new TypeError("Failed to fetch");
    }),
  ).toEqual({ ok: false, error: "No hay conexión. Revisá internet y probá de nuevo." });
});

test("deja pasar la redirección de la acción", async () => {
  await expect(llamar(async () => redirect("/admin"))).rejects.toMatchObject({
    digest: expect.stringContaining("NEXT_REDIRECT"),
  });
});
