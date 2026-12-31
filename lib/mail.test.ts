import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";

const send = vi.hoisted(() => vi.fn());
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

import { enviarMail, mailAviso, mailCliente, mailPago, type DatosMail, type DatosPago } from "./mail";

const variante: Variante = {
  id: 1,
  productoId: 1,
  marca: "Star Nutrition",
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoria: "Proteína",
  ordenCategoria: null,
  sabor: "Chocolate",
  tamano: "1 kg",
  precio: 50000,
  precioOferta: 45000,
  precioVigente: 45000,
  stock: 6,
  visible: true,
  imagen: null,
  fotosExtra: [],
  descripcion: "",
  gramos: null,
  gramosScoop: null,
};

const datos: DatosMail = {
  pedidoId: 12,
  cliente: {
    nombre: "Cliente de Prueba",
    mail: "cliente@example.com",
    whatsapp: "5491111111111",
    dni: "12345678",
  },
  lineas: [
    { variante, cantidad: 2, precioUnitario: 45000, subtotal: 90000 },
    {
      variante: { ...variante, id: 10, submarca: null, nombre: "Creatina", sabor: null },
      cantidad: 1,
      precioUnitario: 25000,
      subtotal: 25000,
    },
  ],
  subtotal: 115000,
  descuento: 11500,
  total: 103500,
  config: {
    descuentoTransferencia: 10,
    alias: "alias.de.prueba",
    cvu: "0000000000000000000000",
    titular: "Titular de prueba",
    direccionRetiro: "Dirección de prueba 123",
    lugarRetiro: "Gimnasio de prueba",
    whatsappTienda: "5491100000000",
    instagram: "",
    linkMapa: "",
    correoContacto: "",
  },
};

const conNombre = (nombre: string): DatosMail => ({
  ...datos,
  cliente: { ...datos.cliente, nombre },
});

const FOTO = "https://base.example.com/storage/v1/object/public/productos/whey.png";
const conFoto: DatosMail = {
  ...datos,
  lineas: [{ ...datos.lineas[0], variante: { ...variante, imagen: FOTO } }],
};

describe("mailCliente", () => {
  test("mailCliente no contiene el DNI", () => {
    const { asunto, html } = mailCliente(datos);
    expect(asunto + html).not.toMatch(/12\.?345\.?678/);
    expect(asunto + html).not.toContain("DNI");
  });

  test("mailCliente incluye alias, cvu, titular, retiro y link de comprobante", () => {
    const { asunto, html } = mailCliente(datos);
    expect(asunto).toBe("Tu pedido #12 en 33 Suplementos");
    for (const texto of [
      "alias.de.prueba",
      "0000000000000000000000",
      "Titular de prueba",
      "Dirección de prueba 123",
      "https://wa.me/5491100000000?text=",
      "Adjuntá la foto o el PDF del comprobante en el chat.",
      "Gimnasio de prueba",
      "Coordiná con nosotros por WhatsApp el día y la hora.",
      "Star Nutrition Platinum Whey Protein Chocolate 1 kg",
      "$115.000",
      "-$11.500",
      "$103.500",
    ]) {
      expect(html).toContain(texto);
    }
  });

  test("mailCliente sin whatsapp no incluye link", () => {
    const { html } = mailCliente({ ...datos, config: { ...datos.config, whatsappTienda: "" } });
    expect(html).not.toContain("wa.me");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("Adjuntá");
  });

  test("sin descuento no muestra la línea de descuento", () => {
    const { html } = mailCliente({ ...datos, descuento: 0, total: 115000 });
    expect(html).not.toContain("Descuento");
  });

  test("omite los datos de config vacíos", () => {
    const { html } = mailCliente({ ...datos, config: { ...datos.config, cvu: "" } });
    expect(html).not.toContain("CVU");
    expect(html).toContain("Alias");
  });

  test("primero la cuenta y el comprobante, después la compra", () => {
    const { html } = mailCliente(datos);
    const orden = [
      "alias.de.prueba",
      "Enviar comprobante por WhatsApp",
      "Tu compra",
      "Retiro en el gimnasio",
    ].map((texto) => html.indexOf(texto));
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
    expect(orden[0]).toBeGreaterThan(-1);
  });

  test("sin alias, CVU ni titular no queda una caja vacía ni una frase cortada", () => {
    const { html } = mailCliente({
      ...datos,
      config: { ...datos.config, alias: "", cvu: "", titular: "" },
    });
    expect(html).not.toContain("a esta cuenta");
    expect(html).toContain("$103.500");
  });
});

describe("mailAviso", () => {
  test("mailAviso incluye DNI, WhatsApp y 'Variantes de este pedido: #1 ×2'", () => {
    const { asunto, html } = mailAviso(datos);
    expect(asunto).toBe("Pedido #12 por $103.500");
    for (const texto of [
      "Cliente de Prueba",
      "cliente@example.com",
      "12.345.678",
      "+54 9 11 1111-1111",
      "Variantes de este pedido: #1 ×2, #10 ×1",
      "$103.500",
    ]) {
      expect(html).toContain(texto);
    }
  });

  test("no pide escribir por WhatsApp ni lleva links", () => {
    const { html } = mailAviso(datos);
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("wa.me");
    expect(html).not.toContain("No respondas");
    expect(html).toContain("Aviso para la tienda.");
  });
});

const pago: DatosPago = {
  pedidoId: 12,
  nombre: "Cliente de Prueba",
  lineas: [
    { titulo: "Star Nutrition Creatina 300 g", cantidad: 2, subtotal: 50000, imagen: null },
  ],
  subtotal: 50000,
  descuento: 5000,
  total: 45000,
  config: datos.config,
};

describe("mailPago", () => {
  test("confirma el monto, la compra y el retiro, con el link para coordinar", () => {
    const { asunto, html } = mailPago(pago);
    expect(asunto).toBe("Recibimos tu pago del pedido #12");
    for (const texto of [
      "Hola, Cliente de Prueba.",
      "Ya confirmamos tu transferencia de <strong>$45.000</strong> del pedido #12.",
      "Star Nutrition Creatina 300 g",
      "Cantidad: 2",
      "$50.000",
      "-$5.000",
      "Gimnasio de prueba",
      "Dirección de prueba 123",
      "https://wa.me/5491100000000?text=",
      "Coordinar entrega por WhatsApp",
    ]) {
      expect(html).toContain(texto);
    }
  });

  test("ya no pide transferir", () => {
    const { html } = mailPago(pago);
    for (const texto of ["alias.de.prueba", "CVU", "Titular", "Cómo pagar", "comprobante"]) {
      expect(html).not.toContain(texto);
    }
  });

  test("sin WhatsApp ni lugar cargados no quedan huecos", () => {
    const { html } = mailPago({
      ...pago,
      config: { ...datos.config, whatsappTienda: "", lugarRetiro: "", direccionRetiro: "" },
    });
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("Lugar");
    expect(html).not.toContain("Retiro en el gimnasio");
    expect(html).toContain("Coordiná con nosotros por WhatsApp el día y la hora.");
  });

  test("escapa el nombre y los productos", () => {
    const { html } = mailPago({
      ...pago,
      nombre: "<b>Ana</b>",
      lineas: [{ titulo: "<i>Whey</i>", cantidad: 1, subtotal: 50000, imagen: null }],
    });
    expect(html).toContain("&lt;b&gt;Ana&lt;/b&gt;");
    expect(html).toContain("&lt;i&gt;Whey&lt;/i&gt;");
  });
});

test.each([
  ["mailCliente", mailCliente],
  ["mailAviso", mailAviso],
])("%s: nombre con <script> se escapa", (_, plantilla) => {
  const { html } = plantilla(conNombre(`<script>alert("1")</script>`));
  expect(html).not.toContain("<script>");
  expect(html).toContain("&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt;");
});

describe.each([
  ["mailCliente", (config: DatosMail["config"]) => mailCliente({ ...datos, config })],
  ["mailPago", (config: DatosMail["config"]) => mailPago({ ...pago, config })],
])("%s", (_, armar) => {
  test("el pie pide no responder y el link ya dice el pedido", () => {
    const { html } = armar(datos.config);
    expect(html).toContain("No respondas a este correo.");
    expect(html).toContain(encodeURIComponent("consulta sobre mi pedido #12"));
  });

  test("sin WhatsApp no hay links ni botones", () => {
    const { html } = armar({ ...datos.config, whatsappTienda: "" });
    expect(html).toContain("No respondas a este correo.");
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("Adjuntá");
    expect(html).not.toContain("escribinos");
  });

  test("con la dirección del sitio cargada, lleva a los pedidos del cliente", () => {
    vi.stubEnv("SITE_URL", "https://tienda.example.com/");
    const { html } = armar(datos.config);
    vi.unstubAllEnvs();
    expect(html).toContain('href="https://tienda.example.com/cuenta"');
    expect(html).toContain("Mirá el estado de tu pedido");
  });

  test("sin la dirección del sitio, el mail queda sin ese link", () => {
    vi.stubEnv("SITE_URL", "");
    const { html } = armar(datos.config);
    vi.unstubAllEnvs();
    expect(html).not.toContain("/cuenta");
    expect(html).not.toContain("Mirá el estado");
  });
});

test.each([
  ["mailCliente", () => mailCliente(conFoto)],
  ["mailAviso", () => mailAviso(conFoto)],
])("%s lleva la foto de cada producto", (_, armar) => {
  vi.stubEnv("SITE_URL", "https://tienda.example.com");
  vi.stubEnv("SUPABASE_URL", "https://base.example.com");
  expect(armar().html).toContain(encodeURIComponent(FOTO));
  vi.unstubAllEnvs();
});

describe("enviarMail", () => {
  const mail = { para: "cliente@example.com", asunto: "Hola", html: "<p>Hola</p>" };

  beforeEach(() => {
    send.mockReset();
    vi.stubEnv("RESEND_API_KEY", "clave-de-prueba");
    vi.stubEnv("MAIL_FROM", "tienda@example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("manda el mail con el remitente configurado", async () => {
    send.mockResolvedValue({ data: { id: "1" }, error: null });
    await enviarMail(mail);
    expect(send).toHaveBeenCalledExactlyOnceWith({
      from: "tienda@example.com",
      to: "cliente@example.com",
      subject: "Hola",
      html: "<p>Hola</p>",
    });
  });

  test("con clave, Resend no lo repite", async () => {
    send.mockResolvedValue({ data: { id: "1" }, error: null });
    await enviarMail({ ...mail, clave: "pago-12" });
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ subject: "Hola" }), {
      idempotencyKey: "pago-12",
    });
  });

  // Mismo aviso con otro texto, por ejemplo si cambió la dirección: el primero ya salió.
  test("si con esa clave ya salió otro, no es un error", async () => {
    send.mockResolvedValue({
      data: null,
      error: { name: "invalid_idempotent_request", message: "ya usada" },
    });
    await expect(enviarMail({ ...mail, clave: "pago-12" })).resolves.toBeUndefined();
  });

  // Resend no lanza cuando rechaza un mail: devuelve `error`.
  test("lanza si Resend devuelve error, sin la dirección en el mensaje", async () => {
    send.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "cliente@example.com no permitido" },
    });
    const error = await enviarMail(mail).catch((e: Error) => e);
    expect(String(error)).toContain("validation_error");
    expect(String(error)).not.toContain("cliente@example.com");
    expect(error).toMatchObject({
      code: "validation_error",
      message: "No se pudo enviar el mail (validation_error)",
    });
  });

  test.each(["RESEND_API_KEY", "MAIL_FROM"])("sin %s → error que la nombra", async (nombre) => {
    vi.stubEnv(nombre, "");
    await expect(enviarMail(mail)).rejects.toThrow(nombre);
    expect(send).not.toHaveBeenCalled();
  });
});
