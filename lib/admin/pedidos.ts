import "server-only";
import { z } from "zod";
import {
  coincide,
  MAX_RESULTADOS,
  patronDeNombre,
  type Busqueda,
} from "@/lib/admin/busqueda";
import { errorDeBase } from "@/lib/admin/error-de-base";
import {
  ESTADOS,
  type EstadoPedido,
  type PedidoAdmin,
  type PedidoDeLista,
} from "@/lib/admin/estados";
import { titulo } from "@/lib/catalogo/variante";
import { formatearFechaCercana } from "@/lib/formato";
import { getSupabase } from "@/lib/supabase";

const POR_PAGINA = 30;
/** Los nombres parecidos que se revisan en una búsqueda: lo que trae Supabase por consulta. */
const MAX_PARECIDOS = 1000;

const COLUMNAS =
  "id, creado_en, nombre, whatsapp, subtotal, descuento, total, estado, notas, stock_descontado, cancelado_por_cliente, " +
  "pedido_items(variante_id, marca, submarca, nombre, sabor, tamano, cantidad, subtotal, descontado)";

const itemSchema = z.object({
  variante_id: z.number(),
  marca: z.string(),
  submarca: z.string().nullable(),
  nombre: z.string(),
  sabor: z.string().nullable(),
  tamano: z.string().nullable(),
  cantidad: z.number(),
  subtotal: z.number(),
  descontado: z.number(),
});

const filaSchema = z.object({
  id: z.number(),
  creado_en: z.string(),
  nombre: z.string(),
  whatsapp: z.string(),
  subtotal: z.number(),
  descuento: z.number(),
  total: z.number(),
  estado: z.enum(ESTADOS),
  notas: z.string().nullable(),
  stock_descontado: z.boolean(),
  cancelado_por_cliente: z.boolean(),
  pedido_items: z.array(itemSchema),
});

const filaConDniSchema = filaSchema.extend({ dni: z.string() });

function aPedido(fila: z.infer<typeof filaSchema>): PedidoDeLista {
  return {
    id: fila.id,
    fecha: formatearFechaCercana(fila.creado_en, new Date()),
    nombre: fila.nombre,
    whatsapp: fila.whatsapp,
    subtotal: fila.subtotal,
    descuento: fila.descuento,
    total: fila.total,
    estado: fila.estado,
    notas: fila.notas ?? "",
    stockDescontado: fila.stock_descontado,
    canceladoPorCliente: fila.cancelado_por_cliente,
    items: fila.pedido_items.map((item) => ({
      varianteId: item.variante_id,
      titulo: titulo(item),
      producto: [item.submarca, item.nombre].filter(Boolean).join(" "),
      detalle: [item.marca, item.sabor, item.tamano].filter(Boolean).join(" · "),
      cantidad: item.cantidad,
      subtotal: item.subtotal,
      descontado: item.descontado,
    })),
  };
}

/** Del más nuevo al más viejo, sin el DNI. */
const pedidosDeLista = () =>
  getSupabase()
    .from("pedidos")
    .select(COLUMNAS)
    .order("id", { ascending: false })
    .order("id", { referencedTable: "pedido_items" });

/** Del más nuevo al más viejo. `antesDe`: el número del último que ya se vio. */
export async function listarPedidos({
  estado,
  antesDe,
}: {
  estado: EstadoPedido;
  antesDe?: number;
}): Promise<{ pedidos: PedidoDeLista[]; hayMas: boolean }> {
  let consulta = pedidosDeLista()
    .eq("estado", estado)
    // Uno de más, para saber si quedan anteriores.
    .limit(POR_PAGINA + 1);
  if (antesDe) consulta = consulta.lt("id", antesDe);
  const { data, error } = await consulta;
  if (error) throw errorDeBase("leer los pedidos", error);
  const filas = z.array(filaSchema).parse(data);
  return { pedidos: filas.slice(0, POR_PAGINA).map(aPedido), hayMas: filas.length > POR_PAGINA };
}

/** Los que coinciden, en cualquier estado y del más nuevo al más viejo. */
export async function buscarPedidos(busqueda: Busqueda): Promise<PedidoDeLista[]> {
  if ("id" in busqueda) return leerEncontrados(pedidosDeLista().eq("id", busqueda.id));
  const ids = await buscarPorNombre(busqueda.nombre);
  return ids.length > 0 ? leerEncontrados(pedidosDeLista().in("id", ids)) : [];
}

async function leerEncontrados(consulta: ReturnType<typeof pedidosDeLista>) {
  const { data, error } = await consulta;
  if (error) throw errorDeBase("buscar los pedidos", error);
  return z.array(filaSchema).parse(data).map(aPedido);
}

/** Aparte y solo con los nombres: con uno corto, casi todos los pedidos se parecen. */
async function buscarPorNombre(nombre: string): Promise<number[]> {
  const { data, error } = await getSupabase()
    .from("pedidos")
    .select("id, nombre")
    .ilike("nombre", patronDeNombre(nombre))
    .order("id", { ascending: false })
    .limit(MAX_PARECIDOS);
  if (error) throw errorDeBase("buscar los pedidos", error);
  return z
    .array(filaSchema.pick({ id: true, nombre: true }))
    .parse(data)
    .filter((fila) => coincide(fila.nombre, nombre))
    .slice(0, MAX_RESULTADOS)
    .map(({ id }) => id);
}

export async function contarPedidos(estado: EstadoPedido): Promise<number> {
  const { count, error } = await getSupabase()
    .from("pedidos")
    .select("id", { count: "exact", head: true })
    .eq("estado", estado);
  if (error) throw errorDeBase("contar los pedidos", error);
  return count ?? 0;
}

export async function leerPedido(id: number): Promise<PedidoAdmin | null> {
  const { data, error } = await getSupabase()
    .from("pedidos")
    .select(`dni, ${COLUMNAS}`)
    .eq("id", id)
    .order("id", { referencedTable: "pedido_items" })
    .maybeSingle();
  if (error) throw errorDeBase("leer el pedido", error);
  if (!data) return null;
  const fila = filaConDniSchema.parse(data);
  return { ...aPedido(fila), dni: fila.dni };
}

const mailSchema = z.object({ clientes: z.object({ mail: z.string() }) });

/** Aparte de `leerPedido`, para que el mail no viaje al navegador. */
export async function leerMailDelCliente(pedidoId: number): Promise<string> {
  const { data, error } = await getSupabase()
    .from("pedidos")
    .select("clientes(mail)")
    .eq("id", pedidoId)
    .maybeSingle();
  if (error) throw errorDeBase("leer el mail del cliente", error);
  return mailSchema.parse(data).clientes.mail;
}

/** `false` si el pedido ya no está como lo vio quien tocó el botón. El stock lo mueve la base. */
export async function cambiarEstado({
  id,
  desde,
  hasta,
}: {
  id: number;
  desde: EstadoPedido;
  hasta: EstadoPedido;
}): Promise<boolean> {
  const { data, error } = await getSupabase()
    .from("pedidos")
    // Lo que cambia el panel lo hizo la tienda, aunque antes lo hubiera cancelado el cliente.
    .update({ estado: hasta, cancelado_por_cliente: false })
    .eq("id", id)
    .eq("estado", desde)
    .select("id");
  if (error) throw errorDeBase("cambiar el estado", error);
  return data.length > 0;
}

export async function guardarNotas(id: number, notas: string): Promise<void> {
  const { error } = await getSupabase()
    .from("pedidos")
    .update({ notas: notas || null })
    .eq("id", id);
  if (error) throw errorDeBase("guardar las notas", error);
}
