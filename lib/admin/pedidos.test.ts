import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const respuesta = vi.hoisted(() => ({
  data: null as unknown,
  error: null as unknown,
  count: null as number | null,
}));
const { from, select, update, eq, lt, order, limit } = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  lt: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
}));

// Cliente falso: cada método devuelve la misma consulta, que se resuelve con `respuesta`.
vi.mock("@/lib/supabase", () => {
  const consulta: Record<string, unknown> = {
    maybeSingle: () => consulta,
    then: (resolver: (r: typeof respuesta) => unknown) => Promise.resolve(respuesta).then(resolver),
  };
  for (const [nombre, espia] of Object.entries({ select, update, eq, lt, order, limit })) {
    consulta[nombre] = (...valores: unknown[]) => (espia(...valores), consulta);
  }
  return { getSupabase: () => ({ from: (tabla: string) => (from(tabla), consulta) }) };
});

import {
  cambiarEstado,
  contarPendientes,
  guardarNotas,
  leerMailDelCliente,
  leerPedido,
  listarPedidos,
} from "./pedidos";

const fila = (id: number, cambios: object = {}) => ({
  id,
  creado_en: "2026-12-26T02:30:00+00:00",
  nombre: "Juan Pérez",
  whatsapp: "1100000000",
  subtotal: 90000,
  descuento: 9000,
  total: 81000,
  estado: "pendiente de pago",
  notas: null,
  stock_descontado: false,
  pedido_items: [
    {
      variante_id: 7,
      marca: "Star Nutrition",
      submarca: null,
      nombre: "Whey",
      sabor: "Chocolate",
      tamano: "1 kg",
      cantidad: 2,
      subtotal: 90000,
      descontado: 0,
    },
  ],
  ...cambios,
});

const pedido = {
  id: 12,
  fecha: "25 dic, 23:30",
  nombre: "Juan Pérez",
  whatsapp: "1100000000",
  subtotal: 90000,
  descuento: 9000,
  total: 81000,
  estado: "pendiente de pago",
  notas: "",
  stockDescontado: false,
  items: [
    {
      varianteId: 7,
      titulo: "Star Nutrition Whey Chocolate 1 kg",
      cantidad: 2,
      subtotal: 90000,
      descontado: 0,
    },
  ],
};

const errorDeBase = { code: "57014", message: "dni 12345678" };

beforeEach(() => {
  respuesta.data = [];
  respuesta.error = null;
  respuesta.count = null;
});

afterEach(() => vi.clearAllMocks());

describe("listarPedidos", () => {
  test("trae los del estado pedido, del más nuevo al más viejo", async () => {
    respuesta.data = [fila(12)];
    expect(await listarPedidos({ estado: "pendiente de pago" })).toEqual({
      pedidos: [pedido],
      hayMas: false,
    });
    expect(from).toHaveBeenCalledWith("pedidos");
    expect(eq).toHaveBeenCalledExactlyOnceWith("estado", "pendiente de pago");
    expect(order).toHaveBeenCalledWith("id", { ascending: false });
    expect(lt).not.toHaveBeenCalled();
  });

  test("no le pide el DNI a la base ni lo devuelve", async () => {
    respuesta.data = [fila(12, { dni: "12345678" })];
    const { pedidos } = await listarPedidos({ estado: "pagado" });
    expect(select.mock.calls[0][0]).not.toContain("dni");
    expect(pedidos[0]).not.toHaveProperty("dni");
  });

  test("pide 31, devuelve 30 y avisa que hay más", async () => {
    respuesta.data = Array.from({ length: 31 }, (_, i) => fila(100 - i));
    const { pedidos, hayMas } = await listarPedidos({ estado: "pagado", antesDe: 101 });
    expect(limit).toHaveBeenCalledExactlyOnceWith(31);
    expect(lt).toHaveBeenCalledExactlyOnceWith("id", 101);
    expect(pedidos).toHaveLength(30);
    expect(pedidos.at(-1)?.id).toBe(71);
    expect(hayMas).toBe(true);
  });

  test("si falla la base, el error lleva solo el código", async () => {
    respuesta.error = errorDeBase;
    await expect(listarPedidos({ estado: "pagado" })).rejects.toThrow(
      "No se pudo leer los pedidos (57014)",
    );
  });
});

test("contarPendientes cuenta sin traer filas", async () => {
  respuesta.count = 3;
  expect(await contarPendientes()).toBe(3);
  expect(select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  expect(eq).toHaveBeenCalledExactlyOnceWith("estado", "pendiente de pago");
});

describe("leerPedido", () => {
  test("trae el pedido con su DNI", async () => {
    respuesta.data = fila(12, { dni: "12345678", notas: "Pasa el lunes" });
    expect(await leerPedido(12)).toEqual({ ...pedido, dni: "12345678", notas: "Pasa el lunes" });
    expect(select.mock.calls[0][0]).toContain("dni");
    expect(eq).toHaveBeenCalledExactlyOnceWith("id", 12);
  });

  test("si no existe, null", async () => {
    respuesta.data = null;
    expect(await leerPedido(999)).toBeNull();
  });
});

describe("leerMailDelCliente", () => {
  test("lo saca de quien hizo el pedido", async () => {
    respuesta.data = { clientes: { mail: "cliente@example.com" } };
    expect(await leerMailDelCliente(12)).toBe("cliente@example.com");
    expect(from).toHaveBeenCalledWith("pedidos");
    expect(select).toHaveBeenCalledWith("clientes(mail)");
    expect(eq).toHaveBeenCalledExactlyOnceWith("id", 12);
  });

  test("si falla la base, falla", async () => {
    respuesta.error = errorDeBase;
    await expect(leerMailDelCliente(12)).rejects.toThrow("(57014)");
  });
});

describe("cambiarEstado", () => {
  test("solo cambia si el pedido sigue como lo vio quien toca", async () => {
    respuesta.data = [];
    expect(await cambiarEstado({ id: 12, desde: "pagado", hasta: "retirado" })).toBe(false);
    expect(update).toHaveBeenCalledExactlyOnceWith({ estado: "retirado" });
    expect(eq).toHaveBeenCalledWith("id", 12);
    expect(eq).toHaveBeenCalledWith("estado", "pagado");
  });

  test("si cambió, true", async () => {
    respuesta.data = [{ id: 12 }];
    expect(await cambiarEstado({ id: 12, desde: "pagado", hasta: "retirado" })).toBe(true);
  });

  test("si falla la base, falla", async () => {
    respuesta.error = errorDeBase;
    await expect(cambiarEstado({ id: 12, desde: "pagado", hasta: "retirado" })).rejects.toThrow(
      "(57014)",
    );
  });
});

describe("guardarNotas", () => {
  test.each([
    ["Pasa el lunes", "Pasa el lunes"],
    ["", null],
  ])("guarda «%s»", async (notas, guardado) => {
    await guardarNotas(12, notas);
    expect(update).toHaveBeenCalledExactlyOnceWith({ notas: guardado });
    expect(eq).toHaveBeenCalledExactlyOnceWith("id", 12);
  });

  test("si falla la base, falla", async () => {
    respuesta.error = errorDeBase;
    await expect(guardarNotas(12, "x")).rejects.toThrow("(57014)");
  });
});
