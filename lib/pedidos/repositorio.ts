import "server-only";
import type { Linea } from "@/lib/pedidos/calculo";
import { getSupabase } from "@/lib/supabase";
import type { Cliente } from "@/lib/validaciones";

export type PedidoNuevo = {
  cliente: Cliente;
  lineas: Linea[];
  subtotal: number;
  descuento: number;
  total: number;
  resumen: string;
};

/** Guarda cliente, pedido e ítems en una sola transacción y devuelve el número de pedido. */
export async function crearPedido(p: PedidoNuevo): Promise<number> {
  const { data, error } = await getSupabase().rpc("crear_pedido", {
    p_cliente: p.cliente,
    p_pedido: {
      resumen: p.resumen,
      subtotal: p.subtotal,
      descuento: p.descuento,
      total: p.total,
    },
    p_items: p.lineas.map(({ variante, cantidad, precioUnitario, subtotal }) => ({
      variante_id: variante.id,
      marca: variante.marca,
      submarca: variante.submarca,
      nombre: variante.nombre,
      sabor: variante.sabor,
      tamano: variante.tamano,
      cantidad,
      precio_unitario: precioUnitario,
      subtotal,
    })),
  });

  // Solo el código: el detalle del error de Postgres puede traer datos del cliente (DNI).
  if (error) throw new Error(`No se pudo guardar el pedido (código ${error.code})`);
  if (typeof data !== "number") throw new Error("crear_pedido no devolvió un número de pedido");
  return data;
}
