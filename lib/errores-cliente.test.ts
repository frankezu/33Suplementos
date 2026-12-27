import { describe, expect, test } from "vitest";
import { erroresCliente } from "./errores-cliente";
import { checkoutSchema } from "./validaciones";

describe("erroresCliente", () => {
  test("devuelve un mensaje solo para los campos con error", () => {
    const errores = erroresCliente(["cliente.mail", "cliente.dni"]);
    expect(Object.keys(errores)).toEqual(["mail", "dni"]);
    expect(errores.mail).toContain("nombre@ejemplo.com");
    expect(errores.dni).toContain("7 u 8 números");
  });

  test("el mensaje de WhatsApp dice cómo escribirlo", () => {
    const { whatsapp } = erroresCliente(["cliente.whatsapp"]);
    expect(whatsapp).toContain("sin 0 ni 15");
    expect(whatsapp).toContain("11 1234-5678");
  });

  test("ignora los errores del carrito y los campos desconocidos", () => {
    expect(erroresCliente(["items", "items.0.cantidad", "cliente", "cliente.otro"])).toEqual({});
  });

  test("todos los datos del cliente que valida el servidor tienen mensaje", () => {
    const cliente = { nombre: "", mail: "", whatsapp: "", dni: "" };
    const { error } = checkoutSchema.safeParse({ items: [{ id: 1, cantidad: 1 }], cliente });
    const campos = error!.issues.map((i) => i.path.join("."));
    expect(Object.keys(erroresCliente(campos)).sort()).toEqual(Object.keys(cliente).sort());
  });
});
