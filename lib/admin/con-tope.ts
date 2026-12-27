import "server-only";

const MAIL_SIN_RESPUESTA_MS = 5000;

/** El envío de un mail no se puede cortar, pero se deja de esperarlo. */
export function conTope(envio: Promise<void>): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const reloj = setTimeout(
      () => rechazar(Object.assign(new Error("Mail sin respuesta"), { code: "mail sin respuesta" })),
      MAIL_SIN_RESPUESTA_MS,
    );
    envio.then(resolver, rechazar).finally(() => clearTimeout(reloj));
  });
}
