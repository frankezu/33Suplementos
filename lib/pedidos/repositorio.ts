import "server-only";
import { titulo } from "@/lib/catalogo/variante";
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
  intento?: string;
};

export type PedidoGuardado = {
  pedidoId: number;
  /** Cuándo se hizo, en formato ISO. */
  fecha: string;
  total: number;
  descuento: number;
  lineas: { id: number; titulo: string; cantidad: number; subtotal: number }[];
};

const COLUMNAS =
  "id, estado, creado_en, descuento, total, pedido_items(variante_id, marca, submarca, nombre, sabor, tamano, cantidad, subtotal)";

/** Postgres: la columna no existe. Pasa hasta que se ejecuta `0007_intento.sql`. */
const COLUMNA_INEXISTENTE = "42703";

/** El pedido que ya se guardó con ese intento, "cancelado" si después se canceló, o null si es una compra nueva. */
export async function buscarPedido(
  intento: string,
): Promise<PedidoGuardado | "cancelado" | null> {
  const { data, error } = await getSupabase()
    .from("pedidos")
    .select(COLUMNAS)
    .order("id", { referencedTable: "pedido_items" })
    .eq("intento", intento)
    .maybeSingle();

  if (error?.code === COLUMNA_INEXISTENTE) {
    console.warn("[pedidos] falta ejecutar 0007_intento.sql: los pedidos se pueden repetir");
    return null;
  }
  if (error) throw new Error(`No se pudo buscar el pedido (código ${error.code})`);
  if (!data) return null;
  if (data.estado === "cancelado") return "cancelado";
  return {
    pedidoId: data.id,
    fecha: data.creado_en,
    total: data.total,
    descuento: data.descuento,
    lineas: data.pedido_items.map((item) => ({
      id: item.variante_id,
      titulo: titulo(item),
      cantidad: item.cantidad,
      subtotal: item.subtotal,
    })),
  };
}

/**
 * Guarda cliente, pedido e ítems en una sola transacción y devuelve el número de pedido.
 * Si el intento ya se había guardado, devuelve el número de ese pedido.
 */
export async function crearPedido(p: PedidoNuevo): Promise<number> {
  const { data, error } = await getSupabase().rpc("crear_pedido", {
    p_cliente: p.cliente,
    p_pedido: {
      resumen: p.resumen,
      subtotal: p.subtotal,
      descuento: p.descuento,
      total: p.total,
      intento: p.intento,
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
