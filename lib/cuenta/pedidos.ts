import "server-only";
import { z } from "zod";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { ESTADOS, type EstadoPedido } from "@/lib/admin/estados";
import { titulo } from "@/lib/catalogo/variante";
import { formatearFechaCercana } from "@/lib/formato";
import { getSupabase } from "@/lib/supabase";

const MAXIMO = 30;

/** Un pedido como lo ve quien lo hizo: sin sus datos personales ni las notas de la tienda. */
export type MiPedido = {
  id: number;
  /** Ya escrita para mostrar. */
  fecha: string;
  estado: EstadoPedido;
  porTransferencia: boolean;
  descuento: number;
  total: number;
  lineas: { id: number; titulo: string; cantidad: number; subtotal: number }[];
};

// `!inner`: sin eso, el filtro por mail no descarta los pedidos de los demás.
const COLUMNAS =
  "id, creado_en, estado, medio, descuento, total, clientes!inner(mail), " +
  "pedido_items(id, marca, submarca, nombre, sabor, tamano, cantidad, subtotal)";

const filaSchema = z.object({
  id: z.number(),
  creado_en: z.string(),
  estado: z.enum(ESTADOS),
  medio: z.string(),
  descuento: z.number(),
  total: z.number(),
  clientes: z.object({ mail: z.string() }),
  pedido_items: z.array(
    z.object({
      id: z.number(),
      marca: z.string(),
      submarca: z.string().nullable(),
      nombre: z.string(),
      sabor: z.string().nullable(),
      tamano: z.string().nullable(),
      cantidad: z.number(),
      subtotal: z.number(),
    }),
  ),
});

/** Los últimos de ese cliente, del más nuevo al más viejo. `mail` tiene que ser el de la sesión. */
export async function listarMisPedidos(mail: string): Promise<MiPedido[]> {
  const { data, error } = await getSupabase()
    .from("pedidos")
    .select(COLUMNAS)
    .eq("clientes.mail", mail)
    .order("id", { ascending: false })
    .order("id", { referencedTable: "pedido_items" })
    .limit(MAXIMO);
  if (error) throw errorDeBase("leer los pedidos del cliente", error);
  const ahora = new Date();
  return (
    z
      .array(filaSchema)
      .parse(data)
      // La base ya los filtró: es un segundo control, para que un error ahí no muestre los de otro.
      .filter((fila) => fila.clientes.mail === mail)
      .map((fila) => ({
        id: fila.id,
        fecha: formatearFechaCercana(fila.creado_en, ahora),
        estado: fila.estado,
        porTransferencia: fila.medio === "transferencia",
        descuento: fila.descuento,
        total: fila.total,
        lineas: fila.pedido_items.map((item) => ({
          id: item.id,
          titulo: titulo(item),
          cantidad: item.cantidad,
          subtotal: item.subtotal,
        })),
      }))
  );
}
