import { describe, expect, test } from "vitest";
import { checkoutSchema } from "./validaciones";

const cliente = {
  nombre: "Cliente de Prueba",
  mail: "cliente@example.com",
  whatsapp: "5491100000000",
  dni: "12345678",
};
const items = [{ id: 1, cantidad: 2 }];

const conCliente = (cambios: object) =>
  checkoutSchema.safeParse({ items, cliente: { ...cliente, ...cambios } });
const conItems = (nuevos: unknown) => checkoutSchema.safeParse({ items: nuevos, cliente });

describe("checkoutSchema: cliente", () => {
  test("acepta un pedido válido", () => {
    expect(checkoutSchema.parse({ items, cliente })).toEqual({ items, cliente });
  });

  test("normaliza dni 12.345.678", () => {
    expect(conCliente({ dni: "12.345.678" }).data?.cliente.dni).toBe("12345678");
  });

  test.each([
    ["+54 9 11 1234-5678", "5491112345678"],
    ["+541112345678", "541112345678"],
    ["11 1234-5678", "1112345678"],
    ["(298) 412.3456", "2984123456"],
    ["+56 9 1234 5678", "56912345678"],
  ])("normaliza whatsapp %j → %s", (escrito, guardado) => {
    expect(conCliente({ whatsapp: escrito }).data?.cliente.whatsapp).toBe(guardado);
  });

  test("mail a minúsculas y sin espacios alrededor", () => {
    expect(conCliente({ mail: "  Cliente@Example.COM " }).data?.cliente.mail).toBe(
      "cliente@example.com",
    );
  });

  test("recorta el nombre", () => {
    expect(conCliente({ nombre: "  Ana  " }).data?.cliente.nombre).toBe("Ana");
  });

  test.each([
    ["nombre", " A "],
    ["nombre", "a".repeat(81)],
    ["mail", "sin-arroba"],
    ["whatsapp", "1234567"],
    ["whatsapp", "1234567890123456"],
    ["dni", "123456"],
    ["dni", "123456789"],
    ["dni", "12345678 abc"],
    ["whatsapp", "llamame al 1112345678"],
    ["whatsapp", ""],
    // Con 0 o 15, sin código de área o de otro país sin "+", WhatsApp no abre el chat.
    ["whatsapp", "011 1234-5678"],
    ["whatsapp", "15 1234-5678"],
    ["whatsapp", "11 15 1234-5678"],
    ["whatsapp", "+54 9 11 15 1234-5678"],
    ["whatsapp", "1234-5678"],
    ["whatsapp", "56 9 1234 5678"],
  ])("rechaza %s %j", (campo, valor) => {
    const resultado = conCliente({ [campo]: valor });
    expect(resultado.error?.issues.map((i) => i.path.join("."))).toEqual([`cliente.${campo}`]);
  });
});

describe("checkoutSchema: carrito", () => {
  test.each([
    ["vacío", []],
    ["cantidad 0", [{ id: 1, cantidad: 0 }]],
    ["cantidad 1.5", [{ id: 1, cantidad: 1.5 }]],
    ["cantidad 100", [{ id: 1, cantidad: 100 }]],
    ["id de texto", [{ id: "1", cantidad: 1 }]],
    ["31 ítems", Array.from({ length: 31 }, (_, i) => ({ id: i + 1, cantidad: 1 }))],
  ])("rechaza carrito con %s", (_, nuevos) => {
    expect(conItems(nuevos).success).toBe(false);
  });

  test("descarta un precio enviado por el navegador", () => {
    expect(conItems([{ id: 1, cantidad: 1, precio: 1 }]).data?.items).toEqual([
      { id: 1, cantidad: 1 },
    ]);
  });
});
