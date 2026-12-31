import { expect, test } from "vitest";
import { mailCambioDeTienda, mailCodigo, mailIngreso } from "./mail";

test("el código va seguido, en el asunto y en el texto", () => {
  const { asunto, html } = mailCodigo("01234567");
  expect(asunto).toBe("01234567 es tu código de verificación");
  expect(html).toContain(">Tu código de verificación es 01234567. Vence en 10 minutos.<");
  expect(html).toContain("Tu código de verificación");
  expect(html).toContain(">01234567<");
  expect(html).toContain("Vence en 10 minutos.");
  expect(html).toContain("Si no lo pediste, no hagas nada.");
});

test("los mails del panel no llevan el pie de los clientes", () => {
  const mails = [
    mailCodigo("01234567"),
    mailCambioDeTienda({ cuenta: CUENTA, whatsapp: null, quien: QUIEN }),
    mailIngreso(INGRESO),
  ];
  for (const { html } of mails) {
    expect(html).toContain("Panel de 33 Suplementos.");
    expect(html).not.toContain("No respondas");
    expect(html).not.toContain("<a ");
  }
});

const CUENTA = {
  alias: "tienda.de.prueba",
  cvu: "0000003100012345678907",
  titular: "<b>Persona</b> & Cía",
};
const QUIEN = "admin@example.com";
const INGRESO = { quien: "uno@example.com", cuando: "27 dic, 15:30", dispositivo: "un iPhone" };

test("el aviso de ingreso dice quién, cuándo y desde qué equipo", () => {
  expect(mailIngreso(INGRESO)).toEqual({
    asunto: "Entraron al panel de 33 Suplementos",
    html: expect.stringContaining("uno@example.com entró el 27 dic, 15:30, desde un iPhone."),
  });
});

test("el aviso de ingreso dice cómo sacar a quien no debía entrar", () => {
  const { html } = mailIngreso({ ...INGRESO, quien: "<b>uno</b>@example.com" });
  expect(html).toContain("en Ajustes, tocá Cerrar las demás sesiones.");
  expect(html).toContain("Después cambiá la contraseña de ese mail.");
  expect(html).not.toContain("<b>");
});

test("si cambió la cuenta, lleva los datos nuevos y quién fue", () => {
  const { asunto, html } = mailCambioDeTienda({ cuenta: CUENTA, whatsapp: null, quien: QUIEN });
  expect(asunto).toBe("Cambiaron los datos para transferir");
  expect(html).toContain("tienda.de.prueba");
  expect(html).toContain("0000003100012345678907");
  expect(html).toContain("&lt;b&gt;Persona&lt;/b&gt; &amp; Cía");
  expect(html).not.toContain("<b>");
  expect(html).toContain(QUIEN);
  expect(html).not.toContain("WhatsApp");
});

test("si cambió el WhatsApp, lleva solo el número nuevo", () => {
  const { asunto, html } = mailCambioDeTienda({
    cuenta: null,
    whatsapp: "5491187654321",
    quien: QUIEN,
  });
  expect(asunto).toBe("Cambió el WhatsApp de la tienda");
  expect(html).toContain("+54 9 11 8765-4321");
  expect(html).toContain(QUIEN);
  expect(html).not.toContain("transfieren");
});

test("si cambiaron los dos, un solo mail dice los dos", () => {
  const { asunto, html } = mailCambioDeTienda({
    cuenta: CUENTA,
    whatsapp: "5491187654321",
    quien: QUIEN,
  });
  expect(asunto).toBe("Cambiaron los datos para transferir y el WhatsApp de la tienda");
  expect(html).toContain("tienda.de.prueba");
  expect(html).toContain("+54 9 11 8765-4321");
});

test("dice qué hacer si no fue nadie de confianza", () => {
  const { html } = mailCambioDeTienda({ cuenta: CUENTA, whatsapp: null, quien: QUIEN });
  expect(html).toContain("corregilo en el panel, en Ajustes");
  expect(html).toContain("ahí mismo tocá Cerrar las demás sesiones");
  expect(html).toContain("quien lo cambió puede seguir adentro.");
  expect(html).not.toContain("avisale");
});

test("un dato vacío se dice", () => {
  const cuenta = { alias: "", cvu: "1", titular: "" };
  const { html } = mailCambioDeTienda({ cuenta, whatsapp: null, quien: QUIEN });
  expect(html).toMatch(/>Alias<.*>sin cargar</);
});
