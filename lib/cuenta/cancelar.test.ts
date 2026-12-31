import { beforeEach, expect, test, vi } from "vitest";

const respuestas = vi.hoisted(() => ({ clientes: {} as object, pedidos: {} as object }));
const { from, update, eq } = vi.hoisted(() => ({ from: vi.fn(), update: vi.fn(), eq: vi.fn() }));
vi.mock("@/lib/supabase", () => {
  const consultar = (tabla: keyof typeof respuestas) => {
    const consulta = {
      select: () => consulta,
      update: (cambios: object) => (update(cambios), consulta),
      eq: (columna: string, valor: unknown) => (eq(columna, valor), consulta),
      maybeSingle: () => Promise.resolve(respuestas[tabla]),
    };
    return consulta;
  };
  return {
    getSupabase: () => ({
      from: (tabla: keyof typeof respuestas) => (from(tabla), consultar(tabla)),
    }),
  };
});

import { cancelarMiPedido } from "./cancelar";

const MAIL = "cliente@example.com";
const cancelado = { id: 12, nombre: "Juan Pérez", total: 60300 };

beforeEach(() => {
  vi.clearAllMocks();
  respuestas.clientes = { data: { id: 7 }, error: null };
  respuestas.pedidos = { data: cancelado, error: null };
});

test("cancela solo si es del cliente, por transferencia y sigue pendiente", async () => {
  expect(await cancelarMiPedido(MAIL, 12)).toEqual(cancelado);
  expect(update).toHaveBeenCalledExactlyOnceWith({
    estado: "cancelado",
    cancelado_por_cliente: true,
  });
  // Las cuatro condiciones van en el mismo update: si la tienda lo marca pagado a la vez, no se pisa.
  expect(eq.mock.calls).toEqual([
    ["mail", MAIL],
    ["id", 12],
    ["cliente_id", 7],
    ["estado", "pendiente de pago"],
    ["medio", "transferencia"],
  ]);
});

test("si no cambió ninguna fila, null", async () => {
  respuestas.pedidos = { data: null, error: null };
  expect(await cancelarMiPedido(MAIL, 12)).toBeNull();
});

test("quien nunca compró no llega a los pedidos", async () => {
  respuestas.clientes = { data: null, error: null };
  expect(await cancelarMiPedido(MAIL, 12)).toBeNull();
  expect(from).toHaveBeenCalledExactlyOnceWith("clientes");
});

test.each(["clientes", "pedidos"] as const)(
  "si falla la base en %s, lanza solo con el código del error",
  async (tabla) => {
    respuestas[tabla] = { data: null, error: { code: "57014", message: MAIL } };
    const error = await cancelarMiPedido(MAIL, 12).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "57014" });
    expect(String(error)).not.toContain(MAIL);
  },
);
