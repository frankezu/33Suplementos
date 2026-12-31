import { afterEach, describe, expect, test, vi } from "vitest";
import { mailCancelado, mailCodigoCliente, mailTopeDeCodigos } from "./mail";

afterEach(() => vi.unstubAllEnvs());

describe("mailCodigoCliente", () => {
  const mail = mailCodigoCliente("482913", "5491100000000");

  test("el código va en el asunto y seguido en el cuerpo, para que el celular lo ofrezca", () => {
    expect(mail.asunto).toBe("482913 es tu código de verificación");
    expect(mail.html).toContain(">482913<");
    expect(mail.html).toContain("Vence en 10 minutos.");
  });

  test("la vista previa ya dice el código: se lee sin abrir el mail", () => {
    expect(mail.html).toContain(">Tu código de verificación es 482913. Vence en 10 minutos.<");
  });

  test("el pie es el de los clientes, con el link de WhatsApp", () => {
    expect(mail.html).toContain("No respondas a este correo.");
    expect(mail.html).toContain("https://wa.me/5491100000000?text=");
  });

  test("sin WhatsApp cargado va sin ese link", () => {
    const { html } = mailCodigoCliente("482913", "");
    expect(html).toContain("No respondas a este correo.");
    expect(html).not.toContain("wa.me");
  });
});

test("mailTopeDeCodigos dice cuántos fueron y qué pasa ahora", () => {
  const { asunto, html } = mailTopeDeCodigos(40);
  expect(asunto).toBe("Se llegó al tope de códigos de hoy");
  expect(html).toContain("40");
  expect(html).toContain("WhatsApp");
  expect(html).toContain("Aviso para la tienda.");
});

test("mailCancelado dice quién canceló y qué hacer si ya había transferido", () => {
  const { asunto, html } = mailCancelado({ id: 12, nombre: "Juan <Pérez>", total: 60300 });
  expect(asunto).toBe("Pedido #12 cancelado por el cliente");
  expect(html).toContain("Juan &lt;Pérez&gt; canceló el pedido #12 ($60.300).");
  expect(html).toContain("Si ya habías recibido la transferencia, escribile para devolvérsela.");
  expect(html).toContain("Aviso para la tienda.");
});
