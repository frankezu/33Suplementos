import { expect, test } from "vitest";
import { comprobantePdf, type DatosComprobante } from "./comprobante";

const pedido: DatosComprobante = {
  pedidoId: 12,
  fecha: "2026-12-24T20:22:00.000Z",
  lineas: [
    { id: 1, titulo: "Star Nutrition Whey Protein Chocolate 1 kg", cantidad: 2, subtotal: 90000 },
    { id: 2, titulo: "ENA Sport Creatina Doypack 300 g", cantidad: 1, subtotal: 22000 },
  ],
  descuento: 11200,
  total: 100800,
  alias: "alias.de.prueba",
  cvu: "0000000000000000000000",
  titular: "Titular de prueba",
  direccionRetiro: "Dirección de prueba 123",
  lugarRetiro: "Gimnasio de prueba",
};

/** El PDF se escribe con un byte por carácter. */
const crudo = (datos: DatosComprobante) =>
  Array.from(comprobantePdf(datos), (byte) => String.fromCharCode(byte)).join("");

/** Los textos que se ven, en orden. */
const textos = (datos: DatosComprobante) =>
  [...crudo(datos).matchAll(/\(((?:\\.|[^\\()])*)\) Tj/g)].map(([, t]) => t.replace(/\\(.)/g, "$1"));

test("muestra el pedido con sus productos, descuento y total", () => {
  const texto = textos(pedido).join("\n");
  for (const dato of [
    "Comprobante del pedido #12",
    "24/12/2026",
    "17:22",
    "2 x Star Nutrition Whey Protein Chocolate 1 kg",
    "$90.000",
    "1 x ENA Sport Creatina Doypack 300 g",
    "$22.000",
    "-$11.200",
    "$100.800",
    "alias.de.prueba",
    "Gimnasio de prueba",
    "Dirección de prueba 123",
  ]) {
    expect(texto).toContain(dato);
  }
});

test("deja claro que falta el pago: no es un comprobante de compra", () => {
  const texto = textos(pedido).join(" ");
  expect(texto).toMatch(/pendiente de pago/i);
  expect(texto).toMatch(/no confirma el pago/i);
  expect(texto).not.toMatch(/comprobante de compra|pagado/i);
});

test("lo que no está cargado no aparece", () => {
  const texto = textos({
    ...pedido,
    fecha: "",
    descuento: 0,
    alias: "",
    cvu: "",
    titular: "",
    lugarRetiro: "",
    direccionRetiro: "",
  }).join("\n");
  expect(texto).toContain("$100.800");
  expect(texto).not.toMatch(/descuento|alias|cvu|titular|transferir|retiro|invalid/i);
});

test("paréntesis, barras y símbolos raros no rompen el archivo", () => {
  const titulo = "Creatina (sin sabor) 50\\50 ñandú 💪 – “Pro”";
  const texto = textos({ ...pedido, lineas: [{ id: 1, titulo, cantidad: 1, subtotal: 1 }] });
  expect(texto.join(" ")).toContain('Creatina (sin sabor) 50\\50 ñandú ? - "Pro"');
});

test("un pedido largo sigue en otra página, sin perder productos ni salirse de la hoja", () => {
  const lineas = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    titulo: `Producto número ${i} con un nombre bastante largo, sabor frutilla y banana, 1 kg`,
    cantidad: 1,
    subtotal: 1000 + i,
  }));
  const pdf = crudo({ ...pedido, lineas });
  const texto = textos({ ...pedido, lineas }).join(" ");

  expect(pdf.match(/\/Type \/Page\b/g)!.length).toBeGreaterThan(1);
  for (const { id, subtotal } of lineas) {
    expect(texto).toContain(`Producto número ${id} `);
    expect(texto).toContain(`$1.0${String(subtotal).slice(2)}`);
  }
  const alturas = [...pdf.matchAll(/ ([\d.]+) Td/g)].map(([, y]) => Number(y));
  expect(Math.min(...alturas)).toBeGreaterThan(30);
});

test("el archivo es un PDF bien armado", () => {
  const pdf = crudo(pedido);
  expect(pdf.startsWith("%PDF-1.4\n")).toBe(true);
  expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);

  // Cada posición de la tabla apunta al objeto que corresponde.
  const inicio = Number(pdf.match(/startxref\n(\d+)/)![1]);
  expect(pdf.slice(inicio, inicio + 4)).toBe("xref");
  const posiciones = [...pdf.slice(inicio).matchAll(/^(\d{10}) 00000 n $/gm)].map(([, n]) => Number(n));
  expect(posiciones.length).toBeGreaterThan(4);
  posiciones.forEach((posicion, i) => {
    expect(pdf.slice(posicion).startsWith(`${i + 1} 0 obj`)).toBe(true);
  });

  for (const [, largo, contenido] of pdf.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) {
    expect(contenido.length).toBe(Number(largo));
  }
});
