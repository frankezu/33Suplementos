import { describe, expect, test } from "vitest";
import { agruparPorCategoria } from "./catalogo/categorias";
import type { Variante } from "./catalogo/variante";
import { estudiosDe, GUIAS, linkGuia } from "./guia";

describe("linkGuia", () => {
  test("coincide con las categorías de la tienda", () => {
    const grupos = agruparPorCategoria(
      ["Creatina", "Proteína", "Pre-entreno"].map((categoria) => ({ categoria }) as Variante),
    );
    expect(grupos.map((g) => linkGuia(g.ancla)?.href)).toEqual([
      "/guia/creatina",
      "/guia/proteina",
      "/guia/pre-entreno",
    ]);
  });

  test("el texto pregunta por el suplemento", () => {
    expect(linkGuia("creatina")?.texto).toBe("¿Qué es la creatina?");
  });

  test("categoría sin guía → null", () => expect(linkGuia("vitaminas")).toBeNull());
});

describe("negritas", () => {
  test.each(GUIAS)("$nombre: toda la que abre cierra", (guia) => {
    const textos = [
      ...guia.queEs,
      ...guia.beneficios.map((b) => b.texto),
      ...guia.comoSeToma,
      ...guia.aTenerEnCuenta,
      ...guia.dudas.map((d) => d.respuesta),
    ];
    for (const texto of textos) expect(texto).toMatch(/^[^*]*(\*\*[^*]+\*\*[^*]*)*$/);
  });
});

describe("estudiosDe", () => {
  test.each(GUIAS)("$nombre: con link y sin repetir", (guia) => {
    const urls = estudiosDe(guia).map((e) => e.url);
    expect(urls.length).toBeGreaterThan(1);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) {
      expect(url).toMatch(/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/|doi\.org\/10\.)/);
    }
  });
});
