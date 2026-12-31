import "server-only";
import { z } from "zod";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { getSupabase } from "@/lib/supabase";

const canceladoSchema = z.object({ id: z.number(), nombre: z.string(), total: z.number() });
export type PedidoCancelado = z.infer<typeof canceladoSchema>;

/**
 * Null si no es suyo, no existe o ya no está pendiente. `mail` tiene que ser el de la sesión: de ahí
 * sale el cliente, nunca del navegador.
 */
export async function cancelarMiPedido(mail: string, id: number): Promise<PedidoCancelado | null> {
  const cliente = await getSupabase().from("clientes").select("id").eq("mail", mail).maybeSingle();
  if (cliente.error) throw errorDeBase("leer el cliente", cliente.error);
  if (!cliente.data) return null;
  // Todo en un solo cambio: si la tienda lo marca pagado a la vez, gana el pago.
  const { data, error } = await getSupabase()
    .from("pedidos")
    .update({ estado: "cancelado", cancelado_por_cliente: true })
    .eq("id", id)
    .eq("cliente_id", cliente.data.id)
    .eq("estado", "pendiente de pago")
    .eq("medio", "transferencia")
    .select("id, nombre, total")
    .maybeSingle();
  if (error) throw errorDeBase("cancelar el pedido", error);
  return data && canceladoSchema.parse(data);
}
