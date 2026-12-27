"use server";

import { z } from "zod";
import { conAdmin } from "@/lib/admin/accion";
import { guardarCategoria, guardarTienda } from "@/lib/admin/tienda";
import { categoriaSchema, tiendaSchema } from "@/lib/admin/validaciones";

// Con lo que se abrió el formulario. Va sin recortar: la cuenta se compara con la de la base.
const conAntes = z.object({
  antes: z.object({
    descuentoTransferencia: z.number(),
    alias: z.string(),
    cvu: z.string(),
    titular: z.string(),
    direccionRetiro: z.string(),
    lugarRetiro: z.string(),
    whatsappTienda: z.string(),
    instagram: z.string(),
    linkMapa: z.string(),
    correoContacto: z.string(),
  }),
});
const datosSchema = z.intersection(tiendaSchema, conAntes);

/** Devuelve lo que quedó guardado. */
export async function guardarDatosTienda(entrada: unknown) {
  return conAdmin(datosSchema, entrada, async ({ antes, ...tienda }, mail) =>
    guardarTienda(tienda, antes, mail),
  );
}

export async function guardarCategoriaAdmin(entrada: unknown) {
  return conAdmin(categoriaSchema, entrada, async (categoria) => {
    await guardarCategoria(categoria);
    return null;
  });
}
