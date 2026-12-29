import "server-only";

const MAIL_SIN_RESPUESTA_MS = 5000;

/** Un envío o una lectura no siempre se puede cortar, pero se deja de esperar. */
export function conTope<T>(
  promesa: Promise<T>,
  { ms = MAIL_SIN_RESPUESTA_MS, codigo = "mail sin respuesta" } = {},
): Promise<T> {
  return new Promise((resolver, rechazar) => {
    const reloj = setTimeout(
      () => rechazar(Object.assign(new Error(codigo), { code: codigo })),
      ms,
    );
    promesa.then(resolver, rechazar).finally(() => clearTimeout(reloj));
  });
}
