import { afterEach, describe, expect, test, vi } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";
import { conPrecios, enviarPedido, mensajeDeError, revisarPedido } from "./enviar";

const compra = {
  items: [{ id: 1, cantidad: 3 }],
  cliente: { nombre: "Cliente", mail: "a@example.com", whatsapp: "5491100000000", dni: "12345678" },
  intento: "3f0c5a52-7c0e-4a53-9d0a-0d6f3f1f2b11",
};

const variante = (id: number, nombre: string, stock: number): Variante => ({
  id,
  productoId: id,
  marca: "Marca",
  submarca: null,
  nombre,
  categoria: "Creatina",
  ordenCategoria: null,
  sabor: null,
  tamano: null,
  precio: 1000,
  precioOferta: null,
  precioVigente: 1000,
  stock,
  visible: true,
  imagen: null,
  fotosExtra: [],
  descripcion: "",
  gramos: null,
  gramosScoop: null,
});
const variantes = [variante(1, "Uno", 2), variante(2, "Dos", 0)];

afterEach(() => {
  vi.unstubAllGlobals();
});

test("manda la compra con su intento y devuelve lo que responde el servidor", async () => {
  const fetch = vi.fn(async () => Response.json({ pedidoId: 12, total: 1000 }));
  vi.stubGlobal("fetch", fetch);

  expect(await enviarPedido(compra)).toEqual({ pedidoId: 12, total: 1000 });
  const [url, opciones] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/checkout");
  expect(opciones.method).toBe("POST");
  expect(JSON.parse(String(opciones.body))).toEqual(compra);
});

test("un rechazo del servidor llega con sus datos", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ error: "items_invalidos", ids: [1] }, { status: 409 }),
  );
  expect(await enviarPedido(compra)).toEqual({ error: "items_invalidos", ids: [1] });
});

test("se corta la conexión → sin_conexion", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("Failed to fetch");
  });
  expect(await enviarPedido(compra)).toEqual({ error: "sin_conexion" });
});

test.each([
  ["una página de error", () => new Response("<h1>502</h1>", { status: 502 })],
  ["un JSON que no es nuestro", () => Response.json({ errorType: "timeout" }, { status: 500 })],
  ["null", () => Response.json(null, { status: 500 })],
])("el servidor responde %s → no_disponible", async (_, responder) => {
  vi.stubGlobal("fetch", async () => responder());
  expect(await enviarPedido(compra)).toEqual({ error: "no_disponible" });
});

test("si queda menos de lo pedido, ofrece bajar la cantidad", () => {
  const mensaje = mensajeDeError({ error: "items_invalidos", ids: [1] }, variantes);
  expect(mensaje).toContain("Marca Uno");
  expect(mensaje).toMatch(/bajá la cantidad/i);
});

test.each([
  ["sin stock", 2, "Marca Dos"],
  ["que ya no existe", 99, "Producto #99"],
])("un producto %s: pide quitarlo, no bajar la cantidad", (_, id, nombre) => {
  const mensaje = mensajeDeError({ error: "items_invalidos", ids: [id] }, variantes);
  expect(mensaje).toContain(nombre);
  expect(mensaje).toMatch(/quitalo/i);
  expect(mensaje).not.toMatch(/cantidad/i);
});

test("con los dos casos juntos, nombra cada producto con lo que hay que hacer", () => {
  const mensaje = mensajeDeError({ error: "items_invalidos", ids: [1, 2] }, variantes);
  expect(mensaje).toMatch(/Marca Dos.*quitalo.*Marca Uno.*bajá la cantidad/i);
});

test("si se cortó la conexión, avisa que reintentar no repite el pedido", () => {
  expect(mensajeDeError({ error: "sin_conexion" }, variantes)).toMatch(/no se (repite|duplica)/i);
});

test("datos rechazados que no son del cliente → el problema está en el carrito", () => {
  expect(
    mensajeDeError({ error: "datos_invalidos", campos: ["items.0.cantidad"] }, variantes),
  ).toMatch(/carrito/i);
});

const cambio = {
  error: "precio_cambiado" as const,
  total: 22500,
  descuentoPct: 10,
  precios: [{ id: 1, precio: 25000 }],
};

test("el cambio de precio llega con los precios nuevos", async () => {
  vi.stubGlobal("fetch", async () => Response.json(cambio, { status: 409 }));
  expect(await enviarPedido(compra)).toEqual(cambio);
});

test("si cambió el precio, pide disculpas, dice el total nuevo y pide confirmar", () => {
  const mensaje = mensajeDeError(cambio, variantes);
  expect(mensaje).toContain("Lo sentimos, el precio cambió");
  expect(mensaje).toContain("$22.500");
  expect(mensaje).toMatch(/confirmá de nuevo/i);
});

test("conPrecios cambia solo el precio de los productos avisados", () => {
  const [uno, dos] = conPrecios(variantes, cambio.precios);
  expect(uno).toEqual({ ...variantes[0], precioVigente: 25000 });
  expect(dos).toEqual(variantes[1]);
});

describe("revisarPedido", () => {
  const { intento: _intento, ...sinIntento } = compra;

  test("pide solo revisar y devuelve si el mail ya está verificado", async () => {
    const fetch = vi.fn(async () => Response.json({ revisado: true, verificado: false }));
    vi.stubGlobal("fetch", fetch);
    expect(await revisarPedido(sinIntento)).toEqual({ revisado: true, verificado: false });
    const [, opciones] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(opciones.body))).toEqual({ ...sinIntento, soloRevisar: true });
  });

  test("un rechazo llega con sus datos, y sin red da sin_conexion", async () => {
    vi.stubGlobal("fetch", async () => Response.json(cambio, { status: 409 }));
    expect(await revisarPedido(sinIntento)).toEqual(cambio);
    vi.stubGlobal("fetch", async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(await revisarPedido(sinIntento)).toEqual({ error: "sin_conexion" });
  });
});

test.each(["falta_ingresar", "demasiados_pedidos"])("el rechazo %s es nuestro", async (error) => {
  vi.stubGlobal("fetch", async () => Response.json({ error }, { status: 401 }));
  expect(await enviarPedido(compra)).toEqual({ error });
});

test("demasiados pedidos en un día: ofrece WhatsApp", () => {
  expect(mensajeDeError({ error: "demasiados_pedidos" }, variantes)).toBe(
    "Ya hiciste 5 pedidos hoy. Escribinos por WhatsApp y te ayudamos.",
  );
});

test("el pedido se canceló en el medio: ofrece hacer otro", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ error: "pedido_cancelado" }, { status: 409 }));
  const respuesta = await enviarPedido(compra);
  expect(respuesta).toEqual({ error: "pedido_cancelado" });
  expect(mensajeDeError({ error: "pedido_cancelado" }, variantes)).toBe(
    "Ese pedido está cancelado. Para hacer uno nuevo, tocá “Confirmar pedido” otra vez.",
  );
});

test("falta ingresar: pide verificar el mail otra vez", () => {
  expect(mensajeDeError({ error: "falta_ingresar" }, variantes)).toBe(
    "Volvé a verificar tu mail para confirmar.",
  );
});

// Al revisar todavía no hay pedido ni botón "Confirmar pedido".
test.each([
  [{ error: "sin_conexion" }, "Se cortó la conexión y no enviamos el código. Probá de nuevo."],
  [
    { ...cambio, total: 60300 },
    "Lo sentimos, el precio cambió. Ahora el total es $60.300. Si estás de acuerdo, tocá “Enviar código” de nuevo.",
  ],
  [{ error: "no_disponible" }, "No pudimos revisar tu pedido. Probá de nuevo en unos minutos."],
] as const)("al revisar, %j lo dice sin nombrar el pedido", (error, texto) => {
  expect(mensajeDeError(error as Parameters<typeof mensajeDeError>[0], variantes, "revisar")).toBe(
    texto,
  );
});
