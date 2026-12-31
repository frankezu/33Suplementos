"use server";

import { after } from "next/server";
import { z } from "zod";
import type { Resultado } from "@/lib/admin/accion";
import { YA_CAMBIO } from "@/lib/admin/estados";
import { cancelarMiPedido, type PedidoCancelado } from "@/lib/cuenta/cancelar";
import { mailCancelado } from "@/lib/cuenta/mail";
import { registrarError } from "@/lib/cuenta/registrar";
import {
  entrarCliente,
  leerCliente,
  pedirCodigoCliente,
  renovarCliente,
  salirCliente,
  type PedidoDeCodigo,
} from "@/lib/cuenta/sesion";
import { variableDeEntorno } from "@/lib/entorno";
import { erroresCliente } from "@/lib/errores-cliente";
import { conexion, permitir } from "@/lib/limites";
import { enviarMail } from "@/lib/mail";
import { mailSchema } from "@/lib/validaciones";

const ingresoSchema = z.object({ mail: mailSchema, codigo: z.string().max(20) });
const idSchema = z.int().positive();

const DEMASIADOS = {
  ok: false,
  error: "Hubo demasiados intentos desde esta conexión. Probá de nuevo en una hora.",
} as const;
const SIN_ENVIAR = "No pudimos enviarte el código. Escribinos por WhatsApp y te ayudamos.";
const TOPES: Record<Exclude<PedidoDeCodigo, "ok">, string> = {
  hora: "Ya te enviamos 3 códigos en la última hora. Usá el último o probá más tarde.",
  dia: "Ya te enviamos 10 códigos hoy. Probá mañana o escribinos por WhatsApp.",
  total: SIN_ENVIAR,
};

/** A diferencia del panel, espera el envío y dice si falla: cualquiera puede pedir un código. */
export async function pedirCodigoCuenta(mail: unknown): Promise<Resultado> {
  const validado = mailSchema.safeParse(mail);
  if (!validado.success) {
    const { mail: error = "" } = erroresCliente(["cliente.mail"]);
    return { ok: false, error, campos: { mail: error } };
  }
  try {
    if (!(await permitir("codigo", await conexion(), 20, 60))) return DEMASIADOS;
    const respuesta = await pedirCodigoCliente(validado.data);
    if (respuesta === "ok") return { ok: true, datos: null };
    const error = TOPES[respuesta];
    // El último que se envió puede servir: con `codigo`, la página muestra la casilla.
    return { ok: false, error, ...(respuesta === "hora" && { campos: { codigo: error } }) };
  } catch (error) {
    registrarError(error);
    return { ok: false, error: SIN_ENVIAR };
  }
}

export async function entrarCuenta(mail: unknown, codigo: unknown): Promise<Resultado> {
  const incorrecto = { ok: false, error: "El código no es correcto o ya venció." } as const;
  const validado = ingresoSchema.safeParse({ mail, codigo });
  if (!validado.success) return incorrecto;
  try {
    if (!(await permitir("ingreso", await conexion(), 60, 60))) return DEMASIADOS;
    const entro = await entrarCliente(validado.data.mail, validado.data.codigo);
    return entro ? { ok: true, datos: null } : incorrecto;
  } catch (error) {
    registrarError(error);
    return { ok: false, error: "No pudimos comprobar el código. Probá en unos minutos." };
  }
}

export async function salirCuenta(): Promise<void> {
  try {
    await salirCliente();
  } catch (error) {
    registrarError(error);
  }
}

/** Solo uno propio y sin pagar. */
export async function cancelarPedido(id: unknown): Promise<Resultado> {
  const validado = idSchema.safeParse(id);
  if (!validado.success) return { ok: false, error: YA_CAMBIO };
  try {
    const mail = await leerCliente();
    if (!mail) {
      return { ok: false, error: "Tu sesión se cerró. Actualizá la página e ingresá de nuevo." };
    }
    const cancelado = await cancelarMiPedido(mail, validado.data);
    if (!cancelado) return { ok: false, error: YA_CAMBIO };
    await renovarCliente();
    after(() => avisarCancelado(cancelado));
    return { ok: true, datos: null };
  } catch (error) {
    registrarError(error);
    return { ok: false, error: "No pudimos cancelar el pedido. Probá de nuevo en unos minutos." };
  }
}

/** El pedido ya está cancelado: si el mail falla, se registra y nada más. */
async function avisarCancelado(pedido: PedidoCancelado): Promise<void> {
  try {
    await enviarMail({ para: variableDeEntorno("MAIL_AVISO"), ...mailCancelado(pedido) });
  } catch (error) {
    registrarError(error);
  }
}
