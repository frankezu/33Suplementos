import { beforeEach, expect, test, vi } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";

const { rpc, from, eq, maybeSingle } = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const eq = vi.fn();
  const consulta = { select: () => consulta, order: () => consulta, eq, maybeSingle };
  return { rpc: vi.fn(), from: vi.fn(() => consulta), eq, maybeSingle };
});
vi.mock("@/lib/supabase", () => ({ getSupabase: () => ({ rpc, from }) }));

import { buscarPedido, crearPedido } from "./repositorio";

const variante: Variante = {
  id: 3,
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

const pedido = {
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
  resumen: "resumen",
};

beforeEach(() => {
  rpc.mockReset();
  maybeSingle.mockReset();
  eq.mockReset().mockReturnValue({ maybeSingle });
});

test("crearPedido llama al rpc con cliente, pedido e ítems con copia de datos", async () => {
  rpc.mockResolvedValue({ data: 12, error: null });

  expect(await crearPedido(pedido)).toBe(12);
  expect(rpc).toHaveBeenCalledExactlyOnceWith("crear_pedido", {
    p_cliente: pedido.cliente,
    p_pedido: { resumen: "resumen", subtotal: 90000, descuento: 9000, total: 81000 },
    p_items: [
      {
        variante_id: 3,
        marca: "Star Nutrition",
        submarca: "Platinum",
        nombre: "Whey Protein",
        sabor: "Chocolate",
        tamano: "1 kg",
        cantidad: 2,
        precio_unitario: 45000,
        subtotal: 90000,
      },
    ],
  });
});

test("crearPedido lanza si el rpc falla, sin datos del cliente en el mensaje", async () => {
  rpc.mockResolvedValue({
    data: null,
    error: { code: "23514", message: "falló", details: "Failing row contains (12345678)" },
  });

  const error = await crearPedido(pedido).catch((e: Error) => e);
  expect(error).toBeInstanceOf(Error);
  expect(String(error)).toContain("23514");
  expect(String(error)).not.toContain("12345678");
});

test("crearPedido lanza si el rpc no devuelve un número", async () => {
  rpc.mockResolvedValue({ data: null, error: null });
  await expect(crearPedido(pedido)).rejects.toThrow();
});

const intento = "3f0c5a52-7c0e-4a53-9d0a-0d6f3f1f2b11";

test("crearPedido manda el intento junto con el pedido", async () => {
  rpc.mockResolvedValue({ data: 12, error: null });
  await crearPedido({ ...pedido, intento });
  expect(rpc.mock.calls[0][1].p_pedido).toMatchObject({ intento, total: 81000 });
});

test("buscarPedido devuelve el pedido guardado con ese intento", async () => {
  maybeSingle.mockResolvedValue({
    data: {
      id: 7,
      creado_en: "2026-12-24T20:15:00.000Z",
      estado: "pendiente de pago",
      descuento: 9000,
      total: 81000,
      pedido_items: [
        {
          variante_id: 3,
          marca: "Star Nutrition",
          submarca: null,
          nombre: "Whey Protein",
          sabor: "Chocolate",
          tamano: "1 kg",
          cantidad: 2,
          subtotal: 90000,
        },
      ],
    },
    error: null,
  });

  expect(await buscarPedido(intento)).toEqual({
    pedidoId: 7,
    fecha: "2026-12-24T20:15:00.000Z",
    descuento: 9000,
    total: 81000,
    lineas: [
      { id: 3, titulo: "Star Nutrition Whey Protein Chocolate 1 kg", cantidad: 2, subtotal: 90000 },
    ],
  });
  expect(from).toHaveBeenCalledWith("pedidos");
  expect(eq).toHaveBeenCalledExactlyOnceWith("intento", intento);
});

test("buscarPedido: si ese pedido ya se canceló, lo dice", async () => {
  maybeSingle.mockResolvedValue({ data: { id: 7, estado: "cancelado" }, error: null });
  expect(await buscarPedido(intento)).toBe("cancelado");
});

test("buscarPedido: intento nuevo → null", async () => {
  maybeSingle.mockResolvedValue({ data: null, error: null });
  expect(await buscarPedido(intento)).toBeNull();
});

test("buscarPedido: sin la migración 0007 la tienda sigue vendiendo", async () => {
  maybeSingle.mockResolvedValue({
    data: null,
    error: { code: "42703", message: "column pedidos.intento does not exist" },
  });
  expect(await buscarPedido(intento)).toBeNull();
});

test("buscarPedido lanza con cualquier otro error", async () => {
  maybeSingle.mockResolvedValue({ data: null, error: { code: "57014", message: "caído" } });
  await expect(buscarPedido(intento)).rejects.toThrow("57014");
});
