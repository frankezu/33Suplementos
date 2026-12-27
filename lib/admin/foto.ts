import "server-only";
import { ErrorParaMostrar, registrarError } from "@/lib/admin/accion";
import { FOTO_ILEGIBLE, FOTO_PESADA, MAXIMO_BYTES } from "@/lib/admin/medidas";
import { esSinFondo } from "@/lib/catalogo/productos";
import { getSupabase } from "@/lib/supabase";

export type TipoFoto = "image/webp" | "image/jpeg" | "image/png";

const EXTENSIONES: Record<TipoFoto, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/** Por los primeros bytes: el nombre y el tipo que declara el archivo no prueban nada. */
export function tipoDeFoto(bytes: Uint8Array): TipoFoto | null {
  const empieza = (firma: number[], desde = 0) =>
    firma.every((byte, i) => bytes[desde + i] === byte);
  if (empieza([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (empieza([0xff, 0xd8, 0xff])) return "image/jpeg";
  // "RIFF", el largo y "WEBP".
  if (empieza([0x52, 0x49, 0x46, 0x46]) && empieza([0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}

/**
 * Un nombre nuevo cada vez: nada se pisa y la caché puede durar un año. Del original solo se
 * conserva si es una foto sin fondo, que la tienda reconoce por el nombre.
 */
export function nombreDeArchivo(original: string, tipo: TipoFoto): string {
  // Un JPEG no tiene transparencia, aunque el nombre diga otra cosa.
  const sinFondo = tipo !== "image/jpeg" && !/\.jpe?g$/i.test(original) && esSinFondo(original);
  return `${crypto.randomUUID()}${sinFondo ? "-sin-fondo" : ""}.${EXTENSIONES[tipo]}`;
}

/** Guarda la foto en Supabase y devuelve su dirección pública. */
export async function subirFoto(archivo: File): Promise<string> {
  if (archivo.size > MAXIMO_BYTES) throw new ErrorParaMostrar(FOTO_PESADA);
  const contenido = new Uint8Array(await archivo.arrayBuffer());
  const tipo = tipoDeFoto(contenido);
  if (!tipo) throw new ErrorParaMostrar(FOTO_ILEGIBLE);

  const nombre = nombreDeArchivo(archivo.name, tipo);
  const bucket = getSupabase().storage.from("productos");
  const { error } = await bucket.upload(nombre, contenido, {
    contentType: tipo,
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) {
    registrarError(error);
    throw new ErrorParaMostrar("No se pudo subir la foto. Probá de nuevo.");
  }
  return bucket.getPublicUrl(nombre).data.publicUrl;
}
