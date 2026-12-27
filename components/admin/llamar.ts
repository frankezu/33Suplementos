import { unstable_rethrow } from "next/navigation";
import type { Resultado } from "@/lib/admin/accion";

/**
 * Toda acción del panel llamada desde un componente pasa por acá: sin señal devuelve un error y
 * lo escrito sigue en la pantalla, en vez de que la reemplace `app/admin/error.tsx`.
 */
export async function llamar<T>(accion: () => Promise<Resultado<T>>): Promise<Resultado<T>> {
  try {
    return await accion();
  } catch (error) {
    // La redirección de una acción llega como error: hay que dejarla seguir.
    unstable_rethrow(error);
    return { ok: false, error: "No hay conexión. Revisá internet y probá de nuevo." };
  }
}
