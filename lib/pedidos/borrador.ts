import { crearAlmacen } from "@/lib/almacen";

/** Lo escrito en el carrito o en "Mi cuenta", por si el celular recarga la página al ir a buscar el código. */
export type Borrador = {
  nombre: string;
  mail: string;
  whatsapp: string;
  /** El último código que se envió: a qué mail y cuándo. Nunca el código. */
  codigo: { mail: string; pedidoEn: number } | null;
};

const VACIO: Borrador = { nombre: "", mail: "", whatsapp: "", codigo: null };

const almacen = crearAlmacen("sessionStorage", "33s-compra");

/** Null si no hay nada, o si lo guardado es de otra versión. */
export function leerBorrador(): Borrador | null {
  try {
    const { nombre, mail, whatsapp, codigo } = JSON.parse(almacen.leer() || "null") ?? {};
    const textos = [nombre, mail, whatsapp].every((valor) => typeof valor === "string");
    const codigoBien =
      codigo === null || (typeof codigo?.mail === "string" && Number.isFinite(codigo.pedidoEn));
    return textos && codigoBien ? { nombre, mail, whatsapp, codigo } : null;
  } catch {
    return null;
  }
}

/** Cambia una parte y deja el resto. Campo por campo, para que el DNI no pueda quedar guardado. */
export function completarBorrador(cambios: Partial<Borrador>): void {
  const { nombre, mail, whatsapp, codigo } = { ...(leerBorrador() ?? VACIO), ...cambios };
  almacen.guardar(JSON.stringify({ nombre, mail, whatsapp, codigo }));
}

export function borrarBorrador(): void {
  almacen.guardar("");
}

export type EstadoDelMail = "sin verificar" | "esperando código" | "verificado";

const CODIGO_VENCE_MS = 10 * 60 * 1000;

export const mismoMail = (uno: string, otro: string): boolean =>
  uno.trim().toLowerCase() === otro.trim().toLowerCase();

/** `ahora`: cuándo se abrió la página. Con ella abierta, la casilla del código se queda. */
export function estadoDelMail(p: {
  mail: string;
  verificado: string | null;
  codigo: Borrador["codigo"];
  ahora: number;
}): EstadoDelMail {
  const { mail, verificado, codigo, ahora } = p;
  if (verificado !== null && mismoMail(mail, verificado)) return "verificado";
  const sirve =
    codigo && mismoMail(mail, codigo.mail) && ahora - codigo.pedidoEn < CODIGO_VENCE_MS;
  return sirve ? "esperando código" : "sin verificar";
}
