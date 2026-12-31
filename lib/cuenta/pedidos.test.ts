import { afterEach, beforeEach, expect, test, vi } from "vitest";

const respuesta = vi.hoisted(() => ({ data: null as unknown, error: null as unknown }));
const { from, select, eq, order, limit } = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
}));
vi.mock("@/lib/supabase", () => {
  const consulta: Record<string, unknown> = {
    then: (resolver: (r: typeof respuesta) => unknown) =>
      Promise.resolve({ ...respuesta }).then(resolver),
  };
  for (const [nombre, espia] of Object.entries({ select, eq, order, limit })) {
    consulta[nombre] = (...valores: unknown[]) => (espia(...valores), consulta);
  }
  return { getSupabase: () => ({ from: (tabla: string) => (from(tabla), consulta) }) };
});

import { listarMisPedidos } from "./pedidos";

const MAIL = "cliente@example.com";
const fila = (cambios: object = {}) => ({
  id: 12,
  creado_en: "2026-12-27T02:30:00+00:00",
  estado: "pendiente de pago",
  medio: "transferencia",
  descuento: 9000,
  total: 81000,
  clientes: { mail: MAIL },
  pedido_items: [
    {
      id: 5,
      marca: "Star Nutrition",
      submarca: "Platinum",
      nombre: "Whey Protein",
      sabor: "Chocolate",
      tamano: "1 kg",
      cantidad: 2,
      subtotal: 90000,
    },
  ],
  ...cambios,
});

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-27T12:00:00Z"), toFake: ["Date"] });
  respuesta.data = [];
  respuesta.error = null;
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

test("pide solo los de ese mail, los 30 más nuevos", async () => {
  await listarMisPedidos(MAIL);
  expect(from).toHaveBeenCalledExactlyOnceWith("pedidos");
  expect(eq).toHaveBeenCalledExactlyOnceWith("clientes.mail", MAIL);
  expect(order).toHaveBeenCalledWith("id", { ascending: false });
  expect(limit).toHaveBeenCalledExactlyOnceWith(30);
});

test("no pide datos personales ni notas", async () => {
  await listarMisPedidos(MAIL);
  const [delPedido] = select.mock.calls[0][0].split("pedido_items");
  expect(delPedido).toContain("clientes!inner(mail)"); // sin `!inner` traería los de todos
  expect(delPedido).not.toMatch(/nombre|dni|whatsapp|notas|\*/);
});

test("arma el pedido", async () => {
  respuesta.data = [fila()];
  expect(await listarMisPedidos(MAIL)).toEqual([
    {
      id: 12,
      fecha: "ayer, 23:30",
      estado: "pendiente de pago",
      porTransferencia: true,
      descuento: 9000,
      total: 81000,
      lineas: [
        {
          id: 5,
          titulo: "Star Nutrition Platinum Whey Protein Chocolate 1 kg",
          cantidad: 2,
          subtotal: 90000,
        },
      ],
    },
  ]);
});

test("con otro medio de pago no ofrece los datos para transferir", async () => {
  respuesta.data = [fila({ medio: "mercadopago" })];
  expect(await listarMisPedidos(MAIL)).toMatchObject([{ porTransferencia: false }]);
});

// Si el filtro de la base dejara de andar, se verían los pedidos de otro.
test("nunca devuelve uno que sea de otro mail", async () => {
  respuesta.data = [fila(), fila({ id: 13, clientes: { mail: "otro@example.com" } })];
  expect((await listarMisPedidos(MAIL)).map(({ id }) => id)).toEqual([12]);
});

test("si falla la base, lanza solo con el código del error", async () => {
  respuesta.error = { code: "57014", message: `${MAIL} dni 12345678` };
  const error = await listarMisPedidos(MAIL).catch((e: unknown) => e);
  expect(error).toMatchObject({ code: "57014" });
  expect(String(error)).not.toContain(MAIL);
});
