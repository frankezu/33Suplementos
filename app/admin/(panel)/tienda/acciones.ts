"use server";

import { z } from "zod";
import { conAdmin } from "@/lib/admin/accion";
import { cerrarDemasSesiones } from "@/lib/admin/sesion";
import { guardarCategorias, guardarTienda } from "@/lib/admin/tienda";
import { categoriasSchema, tiendaSchema } from "@/lib/admin/validaciones";

// Lo que el formulario cree que hay en la base. Va sin recortar: la cuenta se compara con la de ahí.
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

export async function guardarCategoriasAdmin(entrada: unknown) {
  return conAdmin(categoriasSchema, entrada, async (categorias) => {
    await guardarCategorias(categorias);
    return null;
  });
}

/** Las de todos los que entran al panel, menos la del equipo que lo pide. Devuelve cuántas. */
export async function cerrarSesionesAdmin() {
  return conAdmin(z.undefined(), undefined, () => cerrarDemasSesiones(), {
    siFalla: "No pudimos cerrar las sesiones. Probá de nuevo.",
  });
}
