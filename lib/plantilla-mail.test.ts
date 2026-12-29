import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  botonWhatsApp,
  codigoGrande,
  datos,
  detalleCompra,
  encabezado,
  pieCliente,
  plantilla,
  seccion,
  sitio,
} from "./plantilla-mail";

const FOTO = "https://base.example.com/storage/v1/object/public/productos/whey.png";

beforeEach(() => {
  vi.stubEnv("SITE_URL", "https://tienda.example.com/");
  vi.stubEnv("SUPABASE_URL", "https://base.example.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const compra = (imagen: string | null, titulo = "Whey", descuento = 9000) =>
  detalleCompra("Tu compra", {
    lineas: [{ titulo, cantidad: 2, subtotal: 90000, imagen }],
    subtotal: 90000,
    descuento,
    total: 90000 - descuento,
  });

const mailCompleto = () =>
  plantilla({
    previa: "Falta el pago",
    cuerpo: compra(FOTO) + compra(null) + botonWhatsApp("https://wa.me/1", "Enviar"),
    pie: "Aviso",
  });

test.each([
  ["https://tienda.example.com/", "https://tienda.example.com"],
  ["https://tienda.example.com", "https://tienda.example.com"],
  ["http://localhost:3000", null],
  ["", null],
])("sitio con %j → %j", (valor, esperado) => {
  vi.stubEnv("SITE_URL", valor);
  expect(sitio()).toBe(esperado);
});

test("la foto pasa por el optimizador del sitio", () => {
  expect(compra(FOTO)).toContain(
    `src="https://tienda.example.com/_next/image?url=${encodeURIComponent(FOTO)}&amp;w=128&amp;q=75"`,
  );
});

test.each([null, "https://otro.example.com/a.png"])("con la foto %j va el pote", (imagen) => {
  expect(compra(imagen)).toContain('src="https://tienda.example.com/mail/pote.png"');
  expect(compra(imagen)).not.toContain("_next/image");
});

test("la compra dice cantidad, descuento y total", () => {
  for (const texto of ["Tu compra", "Cantidad: 2", "$90.000", "-$9.000", "$81.000"]) {
    expect(compra(null)).toContain(texto);
  }
});

test("sin descuento, la compra dice solo el total", () => {
  const html = compra(null, "Whey", 0);
  expect(html).toContain("Total");
  expect(html).not.toContain("Subtotal");
  expect(html).not.toContain("Descuento");
});

test("escapa los textos, también en los atributos", () => {
  expect(compra(null, '<i>"Whey"</i>')).toContain("&lt;i&gt;&quot;Whey&quot;&lt;/i&gt;");
  expect(botonWhatsApp('https://wa.me/1?text="x"', "Enviar")).toContain("text=&quot;x&quot;");
  expect(botonWhatsApp("https://wa.me/1", "<b>")).toContain("&lt;b&gt;");
  expect(datos([["<b>", "<i>"]])).toMatch(/&lt;b&gt;.*&lt;i&gt;/);
  expect(encabezado("<b>") + seccion("<i>")).toMatch(/&lt;b&gt;.*&lt;i&gt;/);
  expect(plantilla({ previa: "<b>", cuerpo: "", pie: "" })).toContain("&lt;b&gt;");
});

test("toda imagen tiene dirección completa, medidas y alt", () => {
  const imagenes = mailCompleto().match(/<img [^>]*>/g) ?? [];
  expect(imagenes).toHaveLength(4);
  for (const imagen of imagenes) {
    expect(imagen).toContain('src="https://');
    expect(imagen).toMatch(/width="\d+"/);
    expect(imagen).toMatch(/height="\d+"/);
    expect(imagen).toContain('alt="');
  }
});

test("el logo dice el nombre si no se cargan las imágenes", () => {
  expect(mailCompleto()).toContain('alt="33 Suplementos"');
});

test.each(["", "http://localhost:3000"])(
  "con SITE_URL %j no hay imágenes y el nombre va escrito",
  (valor) => {
    vi.stubEnv("SITE_URL", valor);
    expect(mailCompleto()).not.toContain("<img");
    expect(mailCompleto()).toContain(">33 Suplementos<");
  },
);

test("el iPhone no convierte los números en links de teléfono", () => {
  expect(mailCompleto()).toContain(
    '<meta name="format-detection" content="telephone=no,date=no,address=no">',
  );
});

test("en Outlook de Windows, que ignora max-width, el mail también mide 600 px", () => {
  const html = mailCompleto();
  const abre = html.search(/<!--\[if mso\]><table [^>]*width="600"[^>]*><tr><td><!\[endif\]-->/);
  const cierra = html.indexOf("<!--[if mso]></td></tr></table><![endif]-->");
  expect(abre).toBeGreaterThan(-1);
  expect(html.indexOf("33 Suplementos")).toBeGreaterThan(abre);
  expect(cierra).toBeGreaterThan(html.indexOf(">Aviso<"));
});

test("el código va seguido", () => {
  expect(codigoGrande("482913")).toContain(">482913<");
});

test("el pie lleva el link de WhatsApp subrayado", () => {
  const pie = pieCliente("5491100000000", "Hola");
  expect(pie).toContain(
    'No respondas a este correo. Si necesitás ayuda, <a href="https://wa.me/5491100000000?text=Hola"',
  );
  expect(pie).toContain("text-decoration:underline");
  expect(pie).toContain(">escribinos por WhatsApp</a>.");
});

test("sin WhatsApp, el pie no lleva link", () => {
  expect(pieCliente("", "Hola")).toBe("No respondas a este correo.");
});

test("los datos vacíos no se muestran ni dejan una caja vacía", () => {
  expect(datos([["Alias", "a"], ["CVU", ""]])).not.toContain("CVU");
  expect(datos([["Alias", ""]], { caja: true })).toBe("");
});
