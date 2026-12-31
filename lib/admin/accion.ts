import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { leerAdmin } from "@/lib/admin/sesion";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { camposConError, REVISA_LOS_DATOS } from "@/lib/admin/validaciones";

export type Resultado<T = null> =
  | { ok: true; datos: T }
  | { ok: false; error: string; campos?: Record<string, string> };

/** Un error esperado, con un mensaje escrito para quien usa el panel. */
export class ErrorParaMostrar extends Error {}

export { camposConError, SIN_SESION };

/** El log de un error lleva solo su código o su nombre: el mensaje puede traer datos. */
export function registrarError(error: unknown): void {
  const { code, name } = (error ?? {}) as { code?: string; name?: string };
  console.error("[panel]", code || name || "error desconocido");
}

/**
 * Toda acción del panel pasa por acá: sesión, validación, cambio y tienda actualizada.
 * `soloLee`: no cambia nada, así que la tienda no se actualiza.
 * `siFalla`: qué decir si falla la base, también al leer la sesión.
 * `ejecutar` no puede usar `redirect` ni `notFound`: el `catch` los tomaría como un error.
 */
export async function conAdmin<E, T>(
  esquema: z.ZodType<E>,
  entrada: unknown,
  ejecutar: (datos: E, mail: string) => Promise<T>,
  {
    soloLee,
    siFalla = `No se pudo ${soloLee ? "buscar" : "guardar"}. Probá de nuevo.`,
  }: { soloLee?: true; siFalla?: string } = {},
): Promise<Resultado<T>> {
  try {
    const mail = await leerAdmin();
    if (!mail) return { ok: false, error: SIN_SESION };
    const validado = esquema.safeParse(entrada);
    if (!validado.success) {
      return {
        ok: false,
        error: REVISA_LOS_DATOS,
        campos: camposConError(validado.error),
      };
    }
    const datos = await ejecutar(validado.data, mail);
    if (!soloLee) revalidatePath("/", "layout");
    return { ok: true, datos };
  } catch (error) {
    if (error instanceof ErrorParaMostrar) return { ok: false, error: error.message };
    registrarError(error);
    return { ok: false, error: siFalla };
  }
}
