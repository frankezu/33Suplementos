// Sin `server-only`: el formulario de ingreso avisa antes de enviar. El servidor valida siempre.

export const MAIL_INVALIDO = "Escribí un mail válido.";

/** Sin Zod, para no sumarlo a la página de ingreso: alcanza para un mail a medio escribir. */
export function pareceMail(mail: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim());
}
