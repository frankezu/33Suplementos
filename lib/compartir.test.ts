import { afterEach, expect, test, vi } from "vitest";
import { baseDelSitio, descripcionProducto, openGraph } from "./compartir";

afterEach(() => vi.unstubAllEnvs());

test.each([
  ["2 sabores · 907 g", "Proteína · 2 sabores · 907 g. Retirás en Allen."],
  [null, "Proteína. Retirás en Allen."],
])("descripcionProducto con resumen %j", (resumen, esperado) => {
  expect(descripcionProducto({ categoria: "Proteína", resumen })).toBe(esperado);
});

test.each([null, undefined])("sin foto (%j) va la imagen general", (foto) => {
  expect(openGraph(foto)).toMatchObject({ images: ["/compartir.jpg"] });
});
test("con foto va la del producto", () => {
  const foto = "https://x.supabase.co/a.webp";
  expect(openGraph(foto)).toMatchObject({ images: [foto] });
});

test.each([
  ["https://tienda.example.com", "https://otra.example.com", "https://tienda.example.com/"],
  ["", "https://otra.example.com", "https://otra.example.com/"],
  ["", "", "http://localhost:3000/"],
])("baseDelSitio con SITE_URL %j y URL %j", (siteUrl, url, esperado) => {
  vi.stubEnv("SITE_URL", siteUrl);
  vi.stubEnv("URL", url);
  expect(baseDelSitio().href).toBe(esperado);
});
