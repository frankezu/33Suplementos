"use server";

import { z } from "zod";
import { conAdmin, ErrorParaMostrar, registrarError } from "@/lib/admin/accion";
import { ESTADOS, faltantes, PASOS_PEDIDO, type Faltante } from "@/lib/admin/estados";
import { cambiarEstado, guardarNotas, leerPedido } from "@/lib/admin/pedidos";

const id = z.number().int().positive();

const cambioSchema = z
  .object({ id, desde: z.enum(ESTADOS), hasta: z.enum(ESTADOS) })
  .refine(({ desde, hasta }) => PASOS_PEDIDO[desde].some((paso) => paso.hasta === hasta));

const notasSchema = z.object({ id, notas: z.string().trim().max(1000, "Hasta 1000 letras.") });

/** El cambio ya está hecho: si falla esta lectura, no se dice que no se pudo guardar. */
async function faltantesDe(pedidoId: number): Promise<Faltante[]> {
  try {
    const pedido = await leerPedido(pedidoId);
    return pedido ? faltantes(pedido) : [];
  } catch (error) {
    registrarError(error);
    return [];
  }
}

export async function cambiarEstadoPedido(entrada: unknown) {
  return conAdmin(cambioSchema, entrada, async (cambio) => {
    if (!(await cambiarEstado(cambio))) {
      throw new ErrorParaMostrar(
        "Este pedido ya cambió. Actualizá la página para ver cómo quedó.",
      );
    }
    return { faltantes: await faltantesDe(cambio.id) };
  });
}

export async function guardarNotasPedido(entrada: unknown) {
  return conAdmin(notasSchema, entrada, async ({ id, notas }) => {
    await guardarNotas(id, notas);
    return null;
  });
}
