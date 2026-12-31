import { SIN_SESION, SIN_SESION_CIERRE } from "@/lib/admin/sin-sesion";

/** Cómo salió "Cerrar las demás sesiones". */
export function textoCerradas(cantidad: number): string {
  if (cantidad === 0) return "No había otras sesiones abiertas.";
  return cantidad === 1 ? "Se cerró 1 sesión." : `Se cerraron ${cantidad} sesiones.`;
}

export const textoSinCerrar = (error: string): string =>
  error === SIN_SESION ? SIN_SESION_CIERRE : error;
