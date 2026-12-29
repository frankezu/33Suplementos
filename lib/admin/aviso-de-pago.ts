import "server-only";
import { registrarError } from "@/lib/admin/accion";
import { conTope } from "@/lib/admin/con-tope";
import type { PedidoAdmin } from "@/lib/admin/estados";
import { leerMailDelCliente } from "@/lib/admin/pedidos";
import { getConfig, getVariantesPorId } from "@/lib/catalogo";
import { enviarMail, mailPago } from "@/lib/mail";

/** La foto de cada opción comprada. Si no se pueden leer o tardan, el mail sale igual, sin ellas. */
async function leerFotos(pedido: PedidoAdmin): Promise<Map<number, string | null>> {
  try {
    const variantes = await conTope(getVariantesPorId(pedido.items.map((i) => i.varianteId)), {
      ms: 2500,
      codigo: "fotos sin respuesta",
    });
    return new Map(variantes.map((v) => [v.id, v.imagen]));
  } catch (error) {
    registrarError(error);
    return new Map();
  }
}

/** Le confirma el pago a quien compró. Si se marca pagado otra vez en el día, no se repite. */
export async function avisarPago(pedido: PedidoAdmin): Promise<void> {
  const [para, config, fotos] = await Promise.all([
    leerMailDelCliente(pedido.id),
    getConfig(),
    leerFotos(pedido),
  ]);
  const mail = mailPago({
    pedidoId: pedido.id,
    nombre: pedido.nombre,
    lineas: pedido.items.map((i) => ({ ...i, imagen: fotos.get(i.varianteId) ?? null })),
    subtotal: pedido.subtotal,
    descuento: pedido.descuento,
    total: pedido.total,
    config,
  });
  await conTope(enviarMail({ para, clave: `pago-${pedido.id}`, ...mail }));
}
