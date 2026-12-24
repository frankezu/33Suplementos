import { after } from "next/server";
import { getConfig, getVariantesPorId } from "@/lib/catalogo";
import { titulo } from "@/lib/catalogo/variante";
import { tieneDatosDePago, type ConfigTienda } from "@/lib/config";
import { variableDeEntorno } from "@/lib/entorno";
import { enviarMail, mailAviso, mailCliente, type DatosMail } from "@/lib/mail";
import { calcularPedido, resumenPedido } from "@/lib/pedidos/calculo";
import { buscarPedido, crearPedido, type PedidoGuardado } from "@/lib/pedidos/repositorio";
import { checkoutSchema } from "@/lib/validaciones";

/** Respuesta 200: lo que muestra la página de gracias. Sin datos del cliente. */
export type PedidoConfirmado = Omit<
  ConfigTienda,
  "descuentoTransferencia" | "instagram" | "linkMapa" | "correoContacto"
> &
  PedidoGuardado;

export type ErrorCheckout =
  | { error: "datos_invalidos"; campos: string[] }
  | { error: "items_invalidos"; ids: number[] }
  | {
      error: "precio_cambiado";
      total: number;
      descuentoPct: number;
      precios: { id: number; precio: number }[];
    }
  | { error: "no_disponible" };

const responderError = (cuerpo: ErrorCheckout, status: number) =>
  Response.json(cuerpo, { status });

function noDisponible(paso: string, error: unknown) {
  console.error(`[checkout] ${paso}:`, mensaje(error));
  return responderError({ error: "no_disponible" }, 503);
}

function mensaje(error: unknown): string {
  return error instanceof Error ? error.message : "error desconocido";
}

export async function POST(req: Request): Promise<Response> {
  const entrada = checkoutSchema.safeParse(await req.json().catch(() => null));
  if (!entrada.success) {
    const campos = [...new Set(entrada.error.issues.map((i) => i.path.join(".")).filter(Boolean))];
    return responderError({ error: "datos_invalidos", campos }, 400);
  }
  const { items, cliente, intento, totalVisto } = entrada.data;

  let variantes, config, guardado;
  try {
    [variantes, config, guardado] = await Promise.all([
      getVariantesPorId([...new Set(items.map((i) => i.id))]),
      getConfig(),
      intento ? buscarPedido(intento) : null,
    ]);
  } catch (error) {
    return noDisponible("no se pudo leer la base", error);
  }

  // Es un reintento y el pedido ya estaba: vale lo que se guardó, aunque cambie el precio o el stock.
  if (guardado) return confirmar(guardado, config);

  if (!tieneDatosDePago(config)) {
    return noDisponible("pedido rechazado", new Error("config no tiene alias ni CVU"));
  }

  const calculo = calcularPedido(items, variantes, config.descuentoTransferencia);
  if (!calculo.ok) {
    return responderError({ error: "items_invalidos", ids: calculo.idsInvalidos }, 409);
  }
  const { lineas, subtotal, descuento, total } = calculo;

  // La página del carrito puede ser vieja: no se confirma un total que el cliente no vio.
  if (totalVisto !== undefined && totalVisto !== total) {
    const precios = lineas.map((l) => ({ id: l.variante.id, precio: l.precioUnitario }));
    const descuentoPct = config.descuentoTransferencia;
    return responderError({ error: "precio_cambiado", total, descuentoPct, precios }, 409);
  }

  let pedidoId: number;
  try {
    const resumen = resumenPedido(lineas);
    pedidoId = await crearPedido({
      cliente,
      lineas,
      subtotal,
      descuento,
      total,
      resumen,
      intento,
    });
  } catch (error) {
    return noDisponible("no se pudo guardar el pedido", error);
  }

  // Después de responder: si el correo tarda, el cliente no espera.
  after(() => mandarMails({ pedidoId, cliente, lineas, subtotal, descuento, total, config }));

  const resumidas = lineas.map(({ variante, cantidad, subtotal }) => ({
    id: variante.id,
    titulo: titulo(variante),
    cantidad,
    subtotal,
  }));
  const fecha = new Date().toISOString();
  return confirmar({ pedidoId, fecha, total, descuento, lineas: resumidas }, config);
}

function confirmar(pedido: PedidoGuardado, config: ConfigTienda): Response {
  const { alias, cvu, titular, direccionRetiro, lugarRetiro, whatsappTienda } = config;
  return Response.json({
    ...pedido,
    alias,
    cvu,
    titular,
    direccionRetiro,
    lugarRetiro,
    whatsappTienda,
  } satisfies PedidoConfirmado);
}

/** El pedido ya está guardado: si un mail falla, se registra y no cambia la respuesta. */
async function mandarMails(datos: DatosMail): Promise<void> {
  const intentar = async (cual: string, enviar: () => Promise<void>) => {
    try {
      await enviar();
    } catch (error) {
      console.error(`[checkout] pedido #${datos.pedidoId}, mail ${cual}:`, mensaje(error));
    }
  };

  await Promise.all([
    intentar("al cliente", () => enviarMail({ para: datos.cliente.mail, ...mailCliente(datos) })),
    intentar("de aviso", () =>
      enviarMail({ para: variableDeEntorno("MAIL_AVISO"), ...mailAviso(datos) }),
    ),
  ]);
}
