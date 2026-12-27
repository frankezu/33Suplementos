/** Lleva solo el código de Postgres: el mensaje puede traer datos. */
export function errorDeBase(accion: string, { code }: { code?: string }) {
  // supabase-js deja el código vacío cuando no llega a la base.
  const codigo = code || "sin conexión";
  return Object.assign(new Error(`No se pudo ${accion} (${codigo})`), { code: codigo });
}
