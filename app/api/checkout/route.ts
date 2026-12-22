import { getConfig, getVariantesPorId } from "@/lib/catalogo";
import { titulo } from "@/lib/catalogo/variante";
import type { ConfigTienda } from "@/lib/config";
import { variableDeEntorno } from "@/lib/entorno";
import { enviarMail, mailAviso, mailCliente, type DatosMail } from "@/lib/mail";
import { calcularPedido, resumenPedido } from "@/lib/pedidos/calculo";
import { crearPedido } from "@/lib/pedidos/repositorio";
import { checkoutSchema } from "@/lib/validaciones";

/** Respuesta 200: lo que muestra la página de gracias. Sin datos del cliente. */
export type PedidoConfirmado = Omit<
  ConfigTienda,
  "descuentoTransferencia" | "instagram" | "linkMapa" | "correoContacto"
> & {
  pedidoId: number;
  total: number;
  descuento: number;
  lineas: { id: number; titulo: string; cantidad: number; subtotal: number }[];
};

export type ErrorCheckout =
  | { error: "datos_invalidos"; campos: string[] }
  | { error: "items_invalidos"; ids: number[] }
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
  const { items, cliente } = entrada.data;

  let variantes, config;
  try {
    [variantes, config] = await Promise.all([
      getVariantesPorId([...new Set(items.map((i) => i.id))]),
      getConfig(),
    ]);
  } catch (error) {
    return noDisponible("no se pudo leer el catálogo", error);
  }

  const calculo = calcularPedido(items, variantes, config.descuentoTransferencia);
  if (!calculo.ok) {
    return responderError({ error: "items_invalidos", ids: calculo.idsInvalidos }, 409);
  }
  const { lineas, subtotal, descuento, total } = calculo;

  let pedidoId: number;
  try {
    const resumen = resumenPedido(lineas);
    pedidoId = await crearPedido({ cliente, lineas, subtotal, descuento, total, resumen });
  } catch (error) {
    return noDisponible("no se pudo guardar el pedido", error);
  }

  await mandarMails({ pedidoId, cliente, lineas, subtotal, descuento, total, config });

  const { alias, cvu, titular, direccionRetiro, lugarRetiro, whatsappTienda } = config;
  return Response.json({
    pedidoId,
    total,
    descuento,
    lineas: lineas.map(({ variante, cantidad, subtotal }) => ({
      id: variante.id,
      titulo: titulo(variante),
      cantidad,
      subtotal,
    })),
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
