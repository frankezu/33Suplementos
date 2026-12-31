import "server-only";

/** El log de un error lleva solo su código o su nombre: el mensaje puede traer el mail. */
export function registrarError(error: unknown): void {
  const { code, name } = (error ?? {}) as { code?: string; name?: string };
  console.error("[cuenta]", code || name || "error desconocido");
}
