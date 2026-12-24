import type { ErrorCheckout, PedidoConfirmado } from "@/app/api/checkout/route";
import { titulo, type Variante } from "@/lib/catalogo/variante";
import { formatearPesos } from "@/lib/formato";
import type { CheckoutInput } from "@/lib/validaciones";

/** `sin_conexion`: no llegó la respuesta, así que el pedido puede haberse guardado o no. */
export type ErrorEnvio = ErrorCheckout | { error: "sin_conexion" };

export type CambioDePrecio = Extract<ErrorCheckout, { error: "precio_cambiado" }>;

const ERRORES = ["datos_invalidos", "items_invalidos", "precio_cambiado", "no_disponible"];

export async function enviarPedido(compra: CheckoutInput): Promise<PedidoConfirmado | ErrorEnvio> {
  let respuesta: Response;
  try {
    respuesta = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(compra),
    });
  } catch {
    return { error: "sin_conexion" };
  }
  // Si falla el hosting, la respuesta no es una de las nuestras.
  const cuerpo = await respuesta.json().catch(() => null);
  const esNuestra = cuerpo && ("pedidoId" in cuerpo || ERRORES.includes(cuerpo.error));
  return esNuestra ? cuerpo : { error: "no_disponible" };
}

/** Los productos de la página, con los precios que avisó el servidor. */
export function conPrecios(
  variantes: Variante[],
  precios: CambioDePrecio["precios"],
): Variante[] {
  const porId = new Map(precios.map(({ id, precio }) => [id, precio]));
  return variantes.map((v) => ({ ...v, precioVigente: porId.get(v.id) ?? v.precioVigente }));
}

/** Mensaje general del formulario. Los de cada campo están en `lib/errores-cliente.ts`. */
export function mensajeDeError(error: ErrorEnvio, variantes: Variante[]): string {
  switch (error.error) {
    case "items_invalidos":
      return mensajeDeProductos(error.ids, variantes);
    case "precio_cambiado":
      return `Lo sentimos, el precio cambió. Ahora el total es ${formatearPesos(error.total)}. Si estás de acuerdo, confirmá de nuevo.`;
    case "datos_invalidos":
      return "Hay un problema con los productos del carrito. Quitalos y volvé a agregarlos.";
    case "sin_conexion":
      return "Se cortó la conexión. Tocá “Confirmar pedido” otra vez: si ya nos había llegado, no se repite.";
    case "no_disponible":
      return "No pudimos tomar el pedido. Probá de nuevo en unos minutos.";
  }
}

function mensajeDeProductos(ids: number[], variantes: Variante[]): string {
  const porId = new Map(variantes.map((v) => [v.id, v]));
  const quedan = ids.filter((id) => porId.get(id)?.stock);
  const agotados = ids.filter((id) => !porId.get(id)?.stock);
  const nombres = (lista: number[]) =>
    lista
      .map((id) => {
        const variante = porId.get(id);
        return variante ? titulo(variante) : `Producto #${id}`;
      })
      .join(", ");

  return [
    agotados.length === 1 && `Ya no está disponible: ${nombres(agotados)}. Quitalo para continuar.`,
    agotados.length > 1 && `Ya no están disponibles: ${nombres(agotados)}. Quitalos para continuar.`,
    quedan.length > 0 &&
      `No hay tantas unidades de: ${nombres(quedan)}. Bajá la cantidad o sacalo del carrito.`,
  ]
    .filter(Boolean)
    .join(" ");
}
