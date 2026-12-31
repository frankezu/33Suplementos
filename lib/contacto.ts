import { z } from "zod";

/**
 * Un número de 10 dígitos es un celular argentino sin el código de país: se le agrega el 549.
 * Sin eso, WhatsApp no abre el chat. Cualquier otro queda como vino.
 */
export function completarNumero(numero: string): string {
  const digitos = numero.replace(/\D/g, "");
  return digitos.length === 10 ? `549${digitos}` : numero;
}

/**
 * Si el número, tal como se escribió, abre un chat. Con el 0 o el 15 adelante, o sin código de
 * área, WhatsApp no lo encuentra: se rechaza, sin adivinar cómo corregirlo. De otro país, con "+".
 */
export function abreChat(escrito: string): boolean {
  const numeros = escrito.replace(/\D/g, "");
  if (numeros.startsWith("54")) return /^549?(?!15)[1-9]\d{9}$/.test(numeros);
  if (escrito.trim().startsWith("+")) return /^[1-9]\d{7,14}$/.test(numeros);
  return /^(?!15)[1-9]\d{9}$/.test(numeros);
}

/** Link para llamar. El número va con código de país. Null si no hay número cargado. */
export function linkTelefono(numero: string): string | null {
  const digitos = numero.replace(/\D/g, "");
  return digitos ? `tel:+${digitos}` : null;
}

/** Link para escribir un correo. Null si no hay uno válido. */
export function linkCorreo(correo: string): string | null {
  const { data } = z.email().safeParse(correo.trim());
  return data ? `mailto:${data}` : null;
}

/**
 * Códigos de área argentinos de 3 dígitos. Buenos Aires es 11 y el resto tiene 4.
 * El 298 no está: sus números se escriben con 4 (2984), como los muestra WhatsApp.
 */
const AREAS_DE_3 =
  /^(22[013]|23[067]|249|26[01346]|280|29[1479]|336|34[1235]|348|35[138]|36[24]|37[069]|38[013578])/;

/** "5491112345678" → "+54 9 11 1234-5678". Si no es argentino, queda como está escrito. */
export function textoTelefono(numero: string): string {
  const [, movil, local] = numero.replace(/\D/g, "").match(/^54(9?)(\d{10})$/) ?? [];
  if (!local) {
    const texto = numero.trim();
    return /^\d/.test(texto) ? `+${texto}` : texto;
  }

  const largoArea = local.startsWith("11") ? 2 : AREAS_DE_3.test(local) ? 3 : 4;
  const area = local.slice(0, largoArea);
  return `+54 ${movil && "9 "}${area} ${local.slice(largoArea, -4)}-${local.slice(-4)}`;
}

/** Un número guardado, como lo escribiría su dueño en el formulario: "11 1234-5678". */
export function telefonoParaEditar(numero: string): string {
  return textoTelefono(completarNumero(numero)).replace(/^\+54 9 /, "");
}
