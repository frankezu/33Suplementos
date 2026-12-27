import "server-only";
import { conTope } from "@/lib/admin/con-tope";
import type { PedidoAdmin } from "@/lib/admin/estados";
import { leerMailDelCliente } from "@/lib/admin/pedidos";
import { getConfig } from "@/lib/catalogo";
import { enviarMail, mailPago } from "@/lib/mail";

/** Le confirma el pago a quien compró. Si se marca pagado otra vez en el día, no se repite. */
export async function avisarPago(pedido: PedidoAdmin): Promise<void> {
  const [para, config] = await Promise.all([leerMailDelCliente(pedido.id), getConfig()]);
  const mail = mailPago({
    pedidoId: pedido.id,
    nombre: pedido.nombre,
    lineas: pedido.items,
    subtotal: pedido.subtotal,
    descuento: pedido.descuento,
    total: pedido.total,
    config,
  });
  await conTope(enviarMail({ para, clave: `pago-${pedido.id}`, ...mail }));
}
