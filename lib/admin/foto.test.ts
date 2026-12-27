import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { from, upload, getPublicUrl } = vi.hoisted(() => ({
  from: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    storage: { from: (bucket: string) => (from(bucket), { upload, getPublicUrl }) },
  }),
}));

import { ErrorParaMostrar } from "./accion";
import { nombreDeArchivo, subirFoto, tipoDeFoto } from "./foto";

const bytes = (texto: string) => new TextEncoder().encode(texto);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = bytes("RIFF0000WEBPVP8 ");
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

describe("tipoDeFoto", () => {
  test.each([
    ["image/png", PNG],
    ["image/jpeg", JPEG],
    ["image/webp", WEBP],
  ])("reconoce %s", (tipo, contenido) => {
    expect(tipoDeFoto(contenido)).toBe(tipo);
  });

  test.each([
    ["un SVG", bytes('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
    ["un HTML", bytes("<!DOCTYPE html><html></html>")],
    ["un audio RIFF", bytes("RIFF0000WAVEfmt ")],
    ["un PNG cortado", PNG.slice(0, 4)],
    ["un archivo vacío", new Uint8Array()],
  ])("no reconoce %s", (_, contenido) => {
    expect(tipoDeFoto(contenido)).toBeNull();
  });
});

describe("nombreDeArchivo", () => {
  test.each([
    ["Whey Sin_Fondo.png", "image/webp", "-sin-fondo\\.webp"],
    ["whey sinfondo.png", "image/png", "-sin-fondo\\.png"],
    ["IMG 1.jpg", "image/jpeg", "\\.jpg"],
    ["IMG 1.png", "image/webp", "\\.webp"],
    // Un JPEG no tiene transparencia, ni como original ni como resultado.
    ["whey-sin-fondo.png", "image/jpeg", "\\.jpg"],
    ["whey-sin-fondo.JPG", "image/webp", "\\.webp"],
    ["whey-sin-fondo.jpeg", "image/webp", "\\.webp"],
  ] as const)("%s como %s", (original, tipo, final) => {
    expect(nombreDeArchivo(original, tipo)).toMatch(new RegExp(`^${UUID}${final}$`));
  });

  test("no repite nombres", () => {
    expect(nombreDeArchivo("a.png", "image/png")).not.toBe(nombreDeArchivo("a.png", "image/png"));
  });
});

describe("subirFoto", () => {
  const URL_PUBLICA = "https://abc.supabase.co/storage/v1/object/public/productos/a.webp";

  beforeEach(() => {
    upload.mockResolvedValue({ error: null });
    getPublicUrl.mockReturnValue({ data: { publicUrl: URL_PUBLICA } });
  });
  afterEach(() => vi.clearAllMocks());

  test("sube con el tipo que detectó, no con el que dice el archivo", async () => {
    const archivo = new File([WEBP], "mi foto.png", { type: "text/html" });
    expect(await subirFoto(archivo)).toBe(URL_PUBLICA);

    expect(from).toHaveBeenCalledWith("productos");
    const [nombre, contenido, opciones] = upload.mock.calls[0];
    expect(nombre).toMatch(new RegExp(`^${UUID}\\.webp$`));
    expect(contenido).toEqual(WEBP);
    expect(opciones).toEqual({
      contentType: "image/webp",
      upsert: false,
      cacheControl: "31536000",
    });
    expect(getPublicUrl).toHaveBeenCalledExactlyOnceWith(nombre);
  });

  test("acepta justo 3 MB", async () => {
    const contenido = new Uint8Array(3 * 1024 * 1024);
    contenido.set(JPEG);
    expect(await subirFoto(new File([contenido], "a.jpg"))).toBe(URL_PUBLICA);
  });

  test("rechaza más de 3 MB", async () => {
    const contenido = new Uint8Array(3 * 1024 * 1024 + 1);
    contenido.set(JPEG);
    await expect(subirFoto(new File([contenido], "a.jpg"))).rejects.toThrow(
      new ErrorParaMostrar("La foto pesa demasiado. Probá con otra."),
    );
    expect(upload).not.toHaveBeenCalled();
  });

  test("rechaza lo que no es una foto, aunque se llame .jpg", async () => {
    const archivo = new File(["hola"], "nota.jpg", { type: "image/jpeg" });
    await expect(subirFoto(archivo)).rejects.toThrow(
      new ErrorParaMostrar("No pudimos abrir esa foto. Probá con otra o usá una captura de pantalla."),
    );
    expect(upload).not.toHaveBeenCalled();
  });

  test("si Supabase falla, lo dice y registra sin el mensaje", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    upload.mockResolvedValue({ error: { name: "StorageApiError", message: "dato privado" } });
    await expect(subirFoto(new File([PNG], "a.png"))).rejects.toThrow(
      new ErrorParaMostrar("No se pudo subir la foto. Probá de nuevo."),
    );
    expect(log).toHaveBeenCalledExactlyOnceWith("[panel]", "StorageApiError");
    expect(getPublicUrl).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
