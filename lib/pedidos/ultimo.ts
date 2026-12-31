import type { PedidoConfirmado } from "@/app/api/checkout/route";
import { crearAlmacen } from "@/lib/almacen";

const almacen = crearAlmacen("sessionStorage", "33s-ultimo-pedido");

/** Guarda la respuesta del checkout para la página de gracias. No incluye datos del cliente. */
export function guardarUltimoPedido(pedido: PedidoConfirmado): void {
  almacen.guardar(JSON.stringify(pedido));
}

/** Al cancelarlo: la página de gracias ya no muestra los datos para transferir. */
export function olvidarUltimoPedido(pedidoId: number): void {
  if (leerUltimoPedido(almacen.leer())?.pedidoId === pedidoId) almacen.guardar("null");
}

/** Texto guardado, o null si en esta pestaña no se hizo ningún pedido. */
export function textoUltimoPedido(): string | null {
  return almacen.leer();
}

export function leerUltimoPedido(texto: string | null): PedidoConfirmado | null {
  try {
    const pedido = JSON.parse(texto ?? "null");
    if (!Number.isInteger(pedido?.pedidoId) || !Number.isInteger(pedido?.total)) return null;
    // Los pedidos guardados con una versión anterior no traen las líneas o la fecha.
    return { ...pedido, lineas: pedido.lineas ?? [], fecha: pedido.fecha ?? "" };
  } catch {
    return null;
  }
}
