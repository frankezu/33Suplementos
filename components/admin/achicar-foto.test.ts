import { describe, expect, test, vi } from "vitest";
import { elegirCopia, tieneTransparencia } from "./achicar-foto";

const MB = 1024 * 1024;
const blob = (type: string, size = 10) => ({ type, size }) as Blob;
/** Safari: cuando le piden WebP, devuelve un PNG. */
const safari = (pesoPng = 10) =>
  vi.fn(async (tipo: string) =>
    tipo === "image/jpeg" ? blob("image/jpeg") : blob("image/png", pesoPng),
  );

describe("elegirCopia", () => {
  test("con WebP alcanza: no mira los píxeles", async () => {
    const pedir = vi.fn(async (tipo: string) => blob(tipo));
    const transparente = vi.fn(() => true);
    expect((await elegirCopia(pedir, transparente)).type).toBe("image/webp");
    expect(pedir.mock.calls).toEqual([["image/webp"]]);
    expect(transparente).not.toHaveBeenCalled();
  });

  test("sin WebP, lo opaco va como JPEG", async () => {
    const pedir = safari();
    expect((await elegirCopia(pedir, () => false)).type).toBe("image/jpeg");
    expect(pedir.mock.calls).toEqual([["image/webp"], ["image/jpeg"]]);
  });

  test("sin WebP, lo transparente queda en PNG", async () => {
    expect((await elegirCopia(safari(3 * MB), () => true)).type).toBe("image/png");
  });

  test("un PNG de más de 3 MB va como JPEG", async () => {
    expect((await elegirCopia(safari(3 * MB + 1), () => true)).type).toBe("image/jpeg");
  });
});

describe("tieneTransparencia", () => {
  test("mira solo el canal alfa", () => {
    expect(tieneTransparencia(new Uint8ClampedArray([0, 0, 0, 255, 9, 9, 9, 255]))).toBe(false);
    expect(tieneTransparencia(new Uint8ClampedArray([0, 0, 0, 255, 9, 9, 9, 254]))).toBe(true);
  });
});
