import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const respuesta = vi.hoisted(() => ({
  data: null as unknown,
  error: null as unknown,
  count: null as number | null,
}));
const { from, select, update, eq, ilike, en, lt, order, limit } = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  ilike: vi.fn(),
  en: vi.fn(),
  lt: vi.fn(),
  order: vi.fn(),
  limit: vi.fn(),
}));

// Cliente falso: cada método devuelve la misma consulta, que se resuelve con `respuesta`.
// Si `data` es una función, recibe cuántas consultas van.
vi.mock("@/lib/supabase", () => {
  const consulta: Record<string, unknown> = {
    maybeSingle: () => consulta,
    then: (resolver: (r: typeof respuesta) => unknown) => {
      const { data } = respuesta;
      const recibido = typeof data === "function" ? data(from.mock.calls.length) : data;
      return Promise.resolve({ ...respuesta, data: recibido }).then(resolver);
    },
  };
  const metodos = { select, update, eq, ilike, in: en, lt, order, limit };
  for (const [nombre, espia] of Object.entries(metodos)) {
    consulta[nombre] = (...valores: unknown[]) => (espia(...valores), consulta);
  }
  return { getSupabase: () => ({ from: (tabla: string) => (from(tabla), consulta) }) };
});

import {
  buscarPedidos,
  cambiarEstado,
  contarPedidos,
  guardarNotas,
  leerMailDelCliente,
  leerPedido,
  listarPedidos,
} from "./pedidos";
import { ESTADOS } from "./estados";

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
  cancelado_por_cliente: false,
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
  canceladoPorCliente: false,
  items: [
    {
      varianteId: 7,
      titulo: "Star Nutrition Whey Chocolate 1 kg",
      producto: "Whey",
      detalle: "Star Nutrition · Chocolate · 1 kg",
      cantidad: 2,
      subtotal: 90000,
      descontado: 0,
    },
  ],
};

const errorDeBase = { code: "57014", message: "dni 12345678" };

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-27T12:00:00Z"), toFake: ["Date"] });
  respuesta.data = [];
  respuesta.error = null;
  respuesta.count = null;
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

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

  test("cada producto lleva su submarca, y el detalle no lleva datos vacíos", async () => {
    const [item] = fila(12).pedido_items;
    respuesta.data = [
      fila(12, {
        pedido_items: [{ ...item, submarca: "Platinum", nombre: "Whey Protein", sabor: null }],
      }),
    ];
    const { pedidos } = await listarPedidos({ estado: "pagado" });
    expect(pedidos[0].items[0]).toMatchObject({
      producto: "Platinum Whey Protein",
      detalle: "Star Nutrition · 1 kg",
    });
  });

  test("la fecha de ayer se dice así", async () => {
    respuesta.data = [fila(12, { creado_en: "2026-12-27T02:30:00+00:00" })];
    const { pedidos } = await listarPedidos({ estado: "pagado" });
    expect(pedidos[0].fecha).toBe("ayer, 23:30");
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

  test("dice si lo canceló el cliente", async () => {
    respuesta.data = [fila(12, { estado: "cancelado", cancelado_por_cliente: true })];
    const { pedidos } = await listarPedidos({ estado: "cancelado" });
    expect(pedidos[0].canceladoPorCliente).toBe(true);
  });

  test("si falla la base, el error lleva solo el código", async () => {
    respuesta.error = errorDeBase;
    await expect(listarPedidos({ estado: "pagado" })).rejects.toThrow(
      "No se pudo leer los pedidos (57014)",
    );
  });
});

test("contarPedidos cuenta los de un estado sin traer filas", async () => {
  respuesta.count = 3;
  expect(await contarPedidos("pagado")).toBe(3);
  expect(select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  expect(eq).toHaveBeenCalledExactlyOnceWith("estado", "pagado");
});

describe("buscarPedidos", () => {
  /** La primera consulta trae solo `id, nombre`; la segunda, los pedidos con esos ids. */
  function conClientes(clientes: { id: number; nombre: string }[]) {
    respuesta.data = (consulta: number) =>
      consulta === 1
        ? clientes
        : en.mock.lastCall![1].map((id: number) => fila(id, { dni: "12345678" }));
  }

  test("por número, trae ese pedido", async () => {
    respuesta.data = [fila(12)];
    expect(await buscarPedidos({ id: 12 })).toEqual([pedido]);
    expect(eq).toHaveBeenCalledExactlyOnceWith("id", 12);
    expect(ilike).not.toHaveBeenCalled();
  });

  test("por nombre, encuentra las tildes y descarta los parecidos", async () => {
    conClientes([
      { id: 9, nombre: "Martín Gómez" },
      { id: 8, nombre: "Nicolás Gámez" },
      { id: 3, nombre: "Rocío Gomez" },
    ]);
    const pedidos = await buscarPedidos({ nombre: "gomez" });
    expect(select.mock.calls[0]).toEqual(["id, nombre"]);
    expect(ilike).toHaveBeenCalledExactlyOnceWith("nombre", "%g_m_z%");
    expect(limit).toHaveBeenCalledExactlyOnceWith(1000);
    expect(en).toHaveBeenCalledExactlyOnceWith("id", [9, 3]);
    // Las dos consultas, del más nuevo al más viejo.
    expect(order.mock.calls.filter(([, { ascending }]) => ascending === false)).toHaveLength(2);
    expect(pedidos.map(({ id }) => id)).toEqual([9, 3]);
  });

  test("no le pide el DNI a la base ni lo devuelve", async () => {
    conClientes([{ id: 9, nombre: "Ana Paz" }]);
    const [encontrado] = await buscarPedidos({ nombre: "Ana" });
    expect(select.mock.calls.flat().join()).not.toContain("dni");
    expect(encontrado).not.toHaveProperty("dni");
  });

  test("encuentra a un cliente viejo aunque muchos nombres se parezcan", async () => {
    conClientes([
      ...Array.from({ length: 300 }, (_, i) => ({ id: 1000 - i, nombre: "Eva Ruiz" })),
      { id: 5, nombre: "Ana Paz" },
    ]);
    expect((await buscarPedidos({ nombre: "Ana" })).map(({ id }) => id)).toEqual([5]);
  });

  test("trae hasta 30, los más nuevos", async () => {
    conClientes(Array.from({ length: 40 }, (_, i) => ({ id: 100 - i, nombre: "Ana Paz" })));
    const pedidos = await buscarPedidos({ nombre: "Ana" });
    expect(pedidos).toHaveLength(30);
    expect(pedidos.at(-1)?.id).toBe(71);
  });

  test("sin coincidencias, no hace la segunda consulta", async () => {
    conClientes([{ id: 8, nombre: "Nicolás Gámez" }]);
    expect(await buscarPedidos({ nombre: "gomez" })).toEqual([]);
    expect(from).toHaveBeenCalledOnce();
  });

  test("si falla la base, el error lleva solo el código", async () => {
    respuesta.error = errorDeBase;
    await expect(buscarPedidos({ nombre: "gomez" })).rejects.toThrow(
      "No se pudo buscar los pedidos (57014)",
    );
  });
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
    expect(update).toHaveBeenCalledExactlyOnceWith({
      estado: "retirado",
      cancelado_por_cliente: false,
    });
    expect(eq).toHaveBeenCalledWith("id", 12);
    expect(eq).toHaveBeenCalledWith("estado", "pagado");
  });

  // Lo canceló el cliente, la tienda lo volvió a pendiente y después lo canceló ella.
  test.each(ESTADOS)(
    "pasar a %s desde el panel no queda como cancelado por el cliente",
    async (hasta) => {
      await cambiarEstado({ id: 12, desde: "pagado", hasta });
      expect(update).toHaveBeenCalledExactlyOnceWith({
        estado: hasta,
        cancelado_por_cliente: false,
      });
    },
  );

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
