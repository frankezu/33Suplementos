import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";

const {
  getVariantesPorId,
  getConfig,
  crearPedido,
  buscarPedido,
  enviarMail,
  leerCliente,
  renovarCliente,
  permitir,
  tareas,
} = vi.hoisted(() => ({
  getVariantesPorId: vi.fn(),
  getConfig: vi.fn(),
  crearPedido: vi.fn(),
  buscarPedido: vi.fn(),
  enviarMail: vi.fn(),
  leerCliente: vi.fn(),
  renovarCliente: vi.fn(),
  permitir: vi.fn(),
  /** Lo que quedó para después de responder. */
  tareas: [] as (() => Promise<void>)[],
}));

// Se simulan solo los servicios externos; validación, cálculo y plantillas son los reales.
vi.mock("@/lib/catalogo", () => ({ getVariantesPorId, getConfig }));
vi.mock("@/lib/pedidos/repositorio", () => ({ crearPedido, buscarPedido }));
vi.mock("@/lib/cuenta/sesion", () => ({ leerCliente, renovarCliente }));
vi.mock("@/lib/limites", () => ({ permitir }));
vi.mock("next/server", () => ({ after: (tarea: () => Promise<void>) => tareas.push(tarea) }));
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

const responder = (cuerpo: unknown) =>
  POST(
    new Request("http://localhost/api/checkout", {
      method: "POST",
      body: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo),
    }),
  );

/** Responde y además termina lo que quedó para después. */
async function pedir(cuerpo: unknown): Promise<Response> {
  const respuesta = await responder(cuerpo);
  await Promise.all(tareas.splice(0).map((tarea) => tarea()));
  return respuesta;
}

let registro: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: new Date("2026-12-24T20:22:00.000Z"), toFake: ["Date"] });
  tareas.length = 0;
  vi.stubEnv("MAIL_AVISO", "aviso@example.com");
  registro = vi.spyOn(console, "error").mockImplementation(() => {});
  getVariantesPorId.mockResolvedValue([variante]);
  getConfig.mockResolvedValue(config);
  crearPedido.mockResolvedValue(12);
  buscarPedido.mockResolvedValue(null);
  enviarMail.mockResolvedValue(undefined);
  leerCliente.mockResolvedValue("cliente@example.com");
  permitir.mockResolvedValue(true);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("crea pedido con descuento de config y manda 2 mails", async () => {
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 2 }], cliente });

  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toEqual({
    pedidoId: 12,
    fecha: "2026-12-24T20:22:00.000Z",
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
  expect(mails.get("aviso@example.com").html).toContain("12.345.678");
  expect(mails.get("cliente@example.com").html).not.toMatch(/12\.?345\.?678/);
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

test("responde sin esperar a los mails", async () => {
  const respuesta = await responder({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(200);
  expect(enviarMail).not.toHaveBeenCalled();
  expect(tareas).toHaveLength(1);
});

test("config sin alias ni CVU → 503, lo registra y no guarda el pedido", async () => {
  getConfig.mockResolvedValue({ ...config, alias: "", cvu: "" });
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(503);
  expect(await respuesta.json()).toEqual({ error: "no_disponible" });
  expect(crearPedido).not.toHaveBeenCalled();
  expect(JSON.stringify(registro.mock.calls)).toContain("alias");
});

const intento = "3f0c5a52-7c0e-4a53-9d0a-0d6f3f1f2b11";

test("guarda el pedido con su intento", async () => {
  await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, intento });
  expect(buscarPedido).toHaveBeenCalledExactlyOnceWith(intento);
  expect(crearPedido).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ intento }));
});

test("reintento de un pedido ya guardado → devuelve ese, sin repetirlo ni mandar mails", async () => {
  const lineas = [{ id: 1, titulo: "Star Nutrition Whey Protein", cantidad: 1, subtotal: 40000 }];
  const fecha = "2026-12-24T20:15:00.000Z";
  buscarPedido.mockResolvedValue({ pedidoId: 7, fecha, total: 36000, descuento: 4000, lineas });
  // Entre un envío y el otro cambió el precio y se vendió el stock: vale lo que se guardó.
  getVariantesPorId.mockResolvedValue([{ ...variante, stock: 0 }]);

  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, intento });
  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toEqual({
    pedidoId: 7,
    fecha,
    total: 36000,
    descuento: 4000,
    lineas,
    alias: "alias.de.prueba",
    cvu: "0000000000000000000000",
    titular: "Titular de prueba",
    direccionRetiro: "Dirección de prueba 123",
    lugarRetiro: "Gimnasio de prueba",
    whatsappTienda: "",
  });
  expect(crearPedido).not.toHaveBeenCalled();
  expect(enviarMail).not.toHaveBeenCalled();
});

test("reintento de un pedido que se canceló en el medio → 409, no lo confirma", async () => {
  buscarPedido.mockResolvedValue("cancelado");
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, intento });
  expect(respuesta.status).toBe(409);
  expect(await respuesta.json()).toEqual({ error: "pedido_cancelado" });
  expect(crearPedido).not.toHaveBeenCalled();
});

test("no se puede saber si el pedido ya existe → 503, no arriesga un duplicado", async () => {
  buscarPedido.mockRejectedValue(new Error("caído"));
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, intento });
  expect(respuesta.status).toBe(503);
  expect(crearPedido).not.toHaveBeenCalled();
});

test("una página abierta desde antes, sin intento, puede comprar igual", async () => {
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(200);
  expect(buscarPedido).not.toHaveBeenCalled();
});

test("intento que no es un UUID → 400", async () => {
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, intento: "1 or 1=1" });
  expect(respuesta.status).toBe(400);
  expect(crearPedido).not.toHaveBeenCalled();
});

test("el total cambió desde que lo vio → 409 con los precios nuevos, sin guardar el pedido", async () => {
  // Vio 1 x $40.000 con 10 %; ahora vale $45.000.
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, totalVisto: 36000 });
  expect(respuesta.status).toBe(409);
  expect(await respuesta.json()).toEqual({
    error: "precio_cambiado",
    total: 40500,
    descuentoPct: 10,
    precios: [{ id: 1, precio: 45000 }],
  });
  expect(crearPedido).not.toHaveBeenCalled();
  expect(enviarMail).not.toHaveBeenCalled();
});

test("el total es el que vio → guarda el pedido", async () => {
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, totalVisto: 40500 });
  expect(respuesta.status).toBe(200);
  expect(crearPedido).toHaveBeenCalledWith(expect.objectContaining({ total: 40500 }));
});

test("reintento de un pedido ya guardado: no importa que después cambie el precio", async () => {
  buscarPedido.mockResolvedValue({ pedidoId: 7, total: 36000, descuento: 4000, lineas: [] });
  const respuesta = await pedir({
    items: [{ id: 1, cantidad: 1 }],
    cliente,
    intento,
    totalVisto: 36000,
  });
  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toMatchObject({ pedidoId: 7, total: 36000 });
});

test.each([null, "otro@example.com"])("con la sesión %j no guarda ni envía mails", async (sesion) => {
  leerCliente.mockResolvedValue(sesion);
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(401);
  expect(await respuesta.json()).toEqual({ error: "falta_ingresar" });
  expect(crearPedido).not.toHaveBeenCalled();
  expect(enviarMail).not.toHaveBeenCalled();
  expect(permitir).not.toHaveBeenCalled();
});

test("sin stock o con otro precio lo dice antes que la falta de ingreso", async () => {
  leerCliente.mockResolvedValue(null);
  const otroPrecio = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, totalVisto: 36000 });
  expect(otroPrecio.status).toBe(409);
  getVariantesPorId.mockResolvedValue([{ ...variante, stock: 0 }]);
  const sinStock = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(sinStock.status).toBe(409);
});

test("reintentar un pedido ya guardado lo confirma, sin sesión y sin contar para el tope", async () => {
  leerCliente.mockResolvedValue(null);
  buscarPedido.mockResolvedValue({ pedidoId: 7, total: 36000, descuento: 4000, lineas: [] });
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, intento });
  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toMatchObject({ pedidoId: 7 });
  expect(permitir).not.toHaveBeenCalled();
});

test("el sexto pedido del día no se guarda", async () => {
  permitir.mockResolvedValue(false);
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(permitir).toHaveBeenCalledExactlyOnceWith("pedido", "cliente@example.com", 5, 1440);
  expect(respuesta.status).toBe(429);
  expect(await respuesta.json()).toEqual({ error: "demasiados_pedidos" });
  expect(crearPedido).not.toHaveBeenCalled();
});

test("si no se puede revisar el tope, responde 503 y no guarda", async () => {
  permitir.mockRejectedValue(new Error("caído"));
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(503);
  expect(crearPedido).not.toHaveBeenCalled();
});

test.each([
  [null, false],
  ["otro@example.com", false],
  ["cliente@example.com", true],
])("soloRevisar con la sesión %j no guarda ni cuenta para el tope", async (sesion, verificado) => {
  leerCliente.mockResolvedValue(sesion);
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, soloRevisar: true });
  expect(respuesta.status).toBe(200);
  expect(await respuesta.json()).toEqual({ revisado: true, verificado });
  expect(crearPedido).not.toHaveBeenCalled();
  expect(permitir).not.toHaveBeenCalled();
  expect(tareas).toEqual([]);
});

test("soloRevisar también dice los datos mal, la falta de stock y el cambio de precio", async () => {
  leerCliente.mockResolvedValue(null);
  const revisar = async (cambios: object) =>
    (await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, soloRevisar: true, ...cambios })).status;
  expect(await revisar({ cliente: { ...cliente, dni: "1" } })).toBe(400);
  expect(await revisar({ totalVisto: 36000 })).toBe(409);
  getVariantesPorId.mockResolvedValue([{ ...variante, stock: 0 }]);
  expect(await revisar({})).toBe(409);
});

const { mail: _mail, ...sinMail } = cliente;

test("sin mail, usa el de la sesión y lo demás como vino", async () => {
  const respuesta = await pedir({
    items: [{ id: 1, cantidad: 1 }],
    cliente: { ...sinMail, nombre: "Otro Nombre" },
  });
  expect(respuesta.status).toBe(200);
  expect(crearPedido.mock.calls[0][0].cliente).toEqual({
    nombre: "Otro Nombre",
    mail: "cliente@example.com",
    whatsapp: "5491100000000",
    dni: "12345678",
  });
  expect(enviarMail.mock.calls.map(([m]) => m.para)).toContain("cliente@example.com");
});

test("sin mail y sin sesión da 401 y no guarda", async () => {
  leerCliente.mockResolvedValue(null);
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente: sinMail });
  expect(respuesta.status).toBe(401);
  expect(await respuesta.json()).toEqual({ error: "falta_ingresar" });
  expect(crearPedido).not.toHaveBeenCalled();
});

test("si no se puede leer la sesión, responde 503 y no guarda", async () => {
  leerCliente.mockRejectedValue(new Error("caído"));
  const respuesta = await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(respuesta.status).toBe(503);
  expect(await respuesta.json()).toEqual({ error: "no_disponible" });
  expect(crearPedido).not.toHaveBeenCalled();
});

test("al comprar se renueva la sesión; al revisar o sin sesión, no", async () => {
  await pedir({ items: [{ id: 1, cantidad: 1 }], cliente, soloRevisar: true });
  leerCliente.mockResolvedValue(null);
  await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(renovarCliente).not.toHaveBeenCalled();
  leerCliente.mockResolvedValue("cliente@example.com");
  await pedir({ items: [{ id: 1, cantidad: 1 }], cliente });
  expect(renovarCliente).toHaveBeenCalledOnce();
});
