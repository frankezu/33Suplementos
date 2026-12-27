"use server";

import { z } from "zod";
import { conAdmin, ErrorParaMostrar, registrarError } from "@/lib/admin/accion";
import { avisarPago } from "@/lib/admin/aviso-de-pago";
import { leerBusqueda } from "@/lib/admin/busqueda";
import { ESTADOS, faltantes, PASOS_PEDIDO, YA_CAMBIO, type Cambio } from "@/lib/admin/estados";
import { buscarPedidos, cambiarEstado, guardarNotas, leerPedido } from "@/lib/admin/pedidos";

const id = z.number().int().positive();

const cambioSchema = z
  .object({ id, desde: z.enum(ESTADOS), hasta: z.enum(ESTADOS) })
  .refine(({ desde, hasta }) => PASOS_PEDIDO[desde].some((paso) => paso.hasta === hasta));

const notasSchema = z.object({ id, notas: z.string().trim().max(1000, "Hasta 1000 letras.") });

const busquedaSchema = z
  .string()
  .max(100)
  .transform((texto, contexto) => {
    const busqueda = leerBusqueda(texto);
    if (busqueda) return busqueda;
    contexto.addIssue({ code: "custom" });
    return z.NEVER;
  });

/** El cambio ya está hecho: si algo de esto falla, no se dice que no se pudo guardar. */
async function despuesDelCambio(pedidoId: number, avisar: boolean): Promise<Cambio> {
  const resultado: Cambio = { faltantes: [], mail: avisar ? "falló" : null };
  try {
    const pedido = await leerPedido(pedidoId);
    if (!pedido) return resultado;
    resultado.faltantes = faltantes(pedido);
    if (avisar) {
      await avisarPago(pedido);
      resultado.mail = "enviado";
    }
  } catch (error) {
    registrarError(error);
  }
  return resultado;
}

export async function cambiarEstadoPedido(entrada: unknown) {
  return conAdmin(cambioSchema, entrada, async (cambio) => {
    if (!(await cambiarEstado(cambio))) {
      throw new ErrorParaMostrar(YA_CAMBIO);
    }
    // Volver a "pagado" desde "retirado" es corregir un toque: el cliente ya lo sabe.
    const seConfirmoElPago = cambio.desde === "pendiente de pago" && cambio.hasta === "pagado";
    return despuesDelCambio(cambio.id, seConfirmoElPago);
  });
}

export async function buscarPedidosAdmin(texto: unknown) {
  return conAdmin(busquedaSchema, texto, (busqueda) => buscarPedidos(busqueda), {
    soloLee: true,
  });
}

export async function guardarNotasPedido(entrada: unknown) {
  return conAdmin(notasSchema, entrada, async ({ id, notas }) => {
    await guardarNotas(id, notas);
    return null;
  });
}
