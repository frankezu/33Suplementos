import type { PedidoConfirmado } from "@/app/api/checkout/route";

const CLAVE = "33s-ultimo-pedido";

/** Guarda la respuesta del checkout para la página de gracias. No incluye datos del cliente. */
export function guardarUltimoPedido(pedido: PedidoConfirmado): void {
  sessionStorage.setItem(CLAVE, JSON.stringify(pedido));
}

/** Texto guardado, o null si en esta pestaña no se hizo ningún pedido. */
export function textoUltimoPedido(): string | null {
  return sessionStorage.getItem(CLAVE);
}

export function leerUltimoPedido(texto: string | null): PedidoConfirmado | null {
  try {
    const pedido = JSON.parse(texto ?? "null");
    if (!Number.isInteger(pedido?.pedidoId) || !Number.isInteger(pedido?.total)) return null;
    // Los pedidos guardados antes de este cambio no traen las líneas.
    return { ...pedido, lineas: pedido.lineas ?? [] };
  } catch {
    return null;
  }
}
