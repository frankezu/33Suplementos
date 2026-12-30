import { achicarFoto } from "@/components/admin/achicar-foto";
import { llamar } from "@/components/admin/llamar";
import type { Resultado } from "@/lib/admin/accion";
import { FOTO_ILEGIBLE, FOTO_PESADA, MAXIMO_BYTES } from "@/lib/admin/medidas";
import { SIN_SESION, SIN_SESION_FOTO } from "@/lib/admin/sin-sesion";

export type SubirFotoAccion = (datos: FormData) => Promise<Resultado<{ url: string }>>;

/** Achica la foto y la sube. Devuelve su dirección o por qué no se pudo. */
export async function mandarFoto(
  archivo: File,
  subir: SubirFotoAccion,
): Promise<{ url: string } | { motivo: string }> {
  const chica = await achicarFoto(archivo).catch(() => null);
  if (!chica) return { motivo: FOTO_ILEGIBLE };
  // Pasado el límite de Next, el error que llega no dice la causa.
  if (chica.size > MAXIMO_BYTES) return { motivo: FOTO_PESADA };
  const datos = new FormData();
  datos.append("foto", chica);
  const respuesta = await llamar(() => subir(datos));
  if (respuesta.ok) return { url: respuesta.datos.url };
  if (respuesta.error === SIN_SESION) return { motivo: SIN_SESION_FOTO };
  return { motivo: respuesta.campos?.foto ?? respuesta.error };
}
