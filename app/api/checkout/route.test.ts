import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";

const { getVariantesPorId, getConfig, crearPedido, enviarMail } = vi.hoisted(() => ({
  getVariantesPorId: vi.fn(),
  getConfig: vi.fn(),
  crearPedido: vi.fn(),
  enviarMail: vi.fn(),
}));

// Se simulan solo los servicios externos; validación, cálculo y plantillas son los reales.
vi.mock("@/lib/catalogo", () => ({ getVariantesPorId, getConfig }));
vi.mock("@/lib/pedidos/repositorio", () => ({ crearPedido }));
vi.mock("@/lib/mail", async (original) => ({
  ...(await original<typeof import("@/lib/mail")>()),
  enviarMail,
}));

import { POST } from "./route";

const variante: Variante = {
  id: 1,
  productoId: 1,
  marca: "Star Nutrition",
  submarca: "Platinum",
  nombre: "Whey Protein",
  categoria: "Proteína",
  sabor: "Chocolate",
  tamano: "1 kg",
  precio: 50000,
  precioOferta: 45000,
  precioVigente: 45000,
  stock: 6,
  visible: true,
  imagen: null,
  descripcion: "",
  gramos: null,
  gramosScoop: null,
};

const config = {
  descuentoTransferencia: 10,
  alias: "alias.de.prueba",
  cvu: "0000000000000000000000",
  titular: "Titular de prueba",
  direccionRetiro: "Dirección de prueba 123",
  lugarRetiro: "Gimnasio de prueba",
  whatsappTienda: "",
};

const cliente = {
  nombre: "Cliente de Prueba",
  mail: "Cliente@Example.com",
  whatsapp: "+54 9 11 0000-0000",
  dni: "12.345.678",
};

const pedir = (cuerpo: unknown) =>
  POST(
    new Request("http://localhost/api/checkout", {
      method: "POST",
      body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
    }),
  );

let registro: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("MAIL_AVISO", "aviso@example.com");
  registro = vi.spyOn(console, "error").mockImplementation(() => {});
  getVariantesPorId.mockResolvedValue([variante]);
  getConfig.mockResolvedValue(config);
  crearPedido.mockResolvedValue(12);
  enviarMail.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("crea pedido con descuento de config y manda 2 mails", async () => {
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 2 }], cliente });

  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toEqual({
    pedidoId: 12,
    total: 81000,
    descuento: 9000,
    lineas: [
      {
        id: 1,
        titulo: "Star Nutrition Platinum Whey Protein Chocolate 1 kg",
        cantidad: 2,
        subtotal: 90000,
      },
    ],
    alias: "alias.de.prueba",
    cvu: "0000000000000000000000",
    titular: "Titular de prueba",
    direccionRetiro: "Dirección de prueba 123",
    lugarRetiro: "Gimnasio de prueba",
    whatsappTienda: "",
  });
  expect(crearPedido).toHaveBeenCalledExactlyOnceWith({
    cliente: {
      nombre: "Cliente de Prueba",
      mail: "cliente@example.com",
      whatsapp: "5491100000000",
      dni: "12345678",
    },
    lineas: [{ variante, cantidad: 2, precioUnitario: 45000, subtotal: 90000 }],
    subtotal: 90000,
    descuento: 9000,
    total: 81000,
    resumen: "Star Nutrition Platinum Whey Protein Chocolate 1 kg x2 ($45.000 c/u)",
  });

  const mails = new Map(enviarMail.mock.calls.map(([m]) => [m.para, m]));
  expect([...mails.keys()].sort()).toEqual(["aviso@example.com", "cliente@example.com"]);
  expect(mails.get("aviso@example.com").html).toContain("12345678");
  expect(mails.get("cliente@example.com").html).not.toContain("12345678");
});

test("precio enviado por el cliente se ignora", async () => {
  await pedir({
    items: [{ id: 1, cantidad: 1, precio: 1, precioVigente: 1 }],
    cliente,
    total: 1,
    descuento: 99,
  });
  expect(crearPedido).toHaveBeenCalledWith(expect.objectContaining({ subtotal: 45000, total: 40500 }));
});

test("body inválido → 400 con campos", async () => {
  const respuesta = await pedir({
    items: [{ id: 1, cantidad: 1 }],
    cliente: { ...cliente, mail: "sin-arroba", dni: "1" },
  });
  expect(respuesta.status).toBe(400);
  expect(await respuesta.json()).toEqual({
    error: "datos_invalidos",
    campos: ["cliente.mail", "cliente.dni"],
  });
  expect(getVariantesPorId).not.toHaveBeenCalled();
});

test.each(["esto no es json", "", "null"])("cuerpo %j → 400", async (cuerpo) => {
  const respuesta = await pedir(cuerpo);
  expect(respuesta.status).toBe(400);
  expect((await respuesta.json()).error).toBe("datos_invalidos");
});

test("sin stock → 409 y no llama a crearPedido", async () => {
  getVariantesPorId.mockResolvedValue([{ ...variante, stock: 0 }]);
  const respuesta = await pedir({
    items: [
      { id: 1, cantidad: 1 },
      { id: 99, cantidad: 1 },
    ],
    cliente,
  });
  expect(respuesta.status).toBe(409);
  expect(await respuesta.json()).toEqual({ error: "items_invalidos", ids: [1, 99] });
  expect(crearPedido).not.toHaveBeenCalled();
  expect(enviarMail).not.toHaveBeenCalled();
});

test.each([
  ["getVariantesPorId", getVariantesPorId],
  ["getConfig", getConfig],
])("supabase lanza en %s → 503", async (_, funcion) => {
  funcion.mockRejectedValue(new Error("caído"));
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(503);
  expect(await respuesta.json()).toEqual({ error: "no_disponible" });
  expect(crearPedido).not.toHaveBeenCalled();
});

test("crearPedido lanza → 503 y no manda mails", async () => {
  crearPedido.mockRejectedValue(new Error("caído"));
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(503);
  expect(await respuesta.json()).toEqual({ error: "no_disponible" });
  expect(enviarMail).not.toHaveBeenCalled();
});

test("enviarMail lanza → igual 200, intenta los dos y no registra datos del cliente", async () => {
  enviarMail.mockRejectedValue(new Error("Resend caído"));
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(200);
  expect(enviarMail).toHaveBeenCalledTimes(2);

  const logs = JSON.stringify(registro.mock.calls);
  expect(logs).toContain("12");
  for (const dato of ["12345678", "12.345.678", "example.com", "5491100000000", "Cliente de Prueba"]) {
    expect(logs).not.toContain(dato);
  }
});

test("sin MAIL_AVISO → igual 200 y el cliente recibe su mail", async () => {
  vi.stubEnv("MAIL_AVISO", "");
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(200);
  expect(enviarMail.mock.calls.map(([m]) => m.para)).toEqual(["cliente@example.com"]);
});
