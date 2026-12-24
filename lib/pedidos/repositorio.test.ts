import { beforeEach, expect, test, vi } from "vitest";
import type { Variante } from "@/lib/catalogo/variante";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ getSupabase: () => ({ rpc }) }));

import { crearPedido } from "./repositorio";

const variante: Variante = {
  id: 3,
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
