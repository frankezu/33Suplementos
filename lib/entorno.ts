import "server-only";

/** Lee una variable de entorno obligatoria. Si falta, el error dice cuál. */
export function variableDeEntorno(nombre: string): string {
  const valor = process.env[nombre];
  if (!valor) {
    throw Object.assign(new Error(`Falta la variable de entorno ${nombre}`), { code: nombre });
  }
  return valor;
}
