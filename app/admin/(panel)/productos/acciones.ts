"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { conAdmin, ErrorParaMostrar, registrarError } from "@/lib/admin/accion";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { subirFoto } from "@/lib/admin/foto";
import { FOTO_ILEGIBLE } from "@/lib/admin/medidas";
import { MAXIMO_STOCK } from "@/lib/admin/numeros";
import { cambiarStock, guardarProducto, leerProducto } from "@/lib/admin/productos";
import { GUARDADO_SIN_LEER, productoSchema } from "@/lib/admin/validaciones";
import { yaEstaGuardado } from "@/lib/admin/version";

const stockSchema = z.object({
  id: z.number().int().positive(),
  desde: z.number().int().nonnegative(),
  hasta: z.number().int().nonnegative(),
});

export async function cambiarStockOpcion(entrada: unknown) {
  return conAdmin(stockSchema, entrada, async (cambio) => {
    // Fuera del esquema, para que el aviso diga qué hacer: pasa al restar de un stock mayor.
    if (cambio.hasta > MAXIMO_STOCK) {
      throw new ErrorParaMostrar(
        `El stock va de 0 a ${MAXIMO_STOCK}. Escribí un número en ese rango.`,
      );
    }
    return cambiarStock(cambio);
  });
}

const guardarSchema = z.intersection(
  productoSchema,
  // La del producto cuando se abrió el formulario. Null: se está creando.
  z.object({ version: z.string().max(40).nullable() }),
);

export async function guardarProductoAdmin(entrada: unknown) {
  return conAdmin(guardarSchema, entrada, async ({ version, ...producto }) => {
    if (producto.id !== null) {
      const actual = await leerProducto(producto.id);
      if (!actual) throw errorDeBase("leer el producto", { code: "sin producto" });
      if (actual.version !== version) {
        if (yaEstaGuardado(actual, producto)) return actual;
        throw new ErrorParaMostrar(
          "Este producto cambió desde que lo abriste. Recargá la página para ver cómo quedó.",
        );
      }
    }
    const id = await guardarProducto(producto);
    // Ya está guardado: si falla la lectura, no se puede decir que no se guardó.
    const guardado = await leerProducto(id).catch((error) => {
      registrarError(error);
      return null;
    });
    if (!guardado) {
      // Con un error, `conAdmin` no actualiza la tienda.
      revalidatePath("/", "layout");
      throw new ErrorParaMostrar(GUARDADO_SIN_LEER);
    }
    return guardado;
  });
}

// Un solo campo, "foto", con un archivo que tenga algo.
const fotoSchema = z.unknown().transform((entrada, contexto) => {
  if (entrada instanceof FormData) {
    const [campo, ...demas] = [...entrada];
    if (campo && demas.length === 0) {
      const [nombre, valor] = campo;
      if (nombre === "foto" && valor instanceof File && valor.size > 0) return valor;
    }
  }
  contexto.addIssue({ code: "custom", path: ["foto"], message: FOTO_ILEGIBLE });
  return z.NEVER;
});

/** Sube la foto al elegirla; el producto la toma recién al guardar. */
export async function subirFotoProducto(datos: FormData) {
  return conAdmin(fotoSchema, datos, async (foto) => ({ url: await subirFoto(foto) }));
}
