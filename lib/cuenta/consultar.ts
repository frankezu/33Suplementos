import type { Cuenta } from "@/app/api/cuenta/route";

const SIN_RESPUESTA_MS = 8000;

/** La cuenta iniciada en este equipo. Null si no hay, o si no se pudo saber: se compra con código. */
export async function consultarCuenta(): Promise<Cuenta | null> {
  try {
    const respuesta = await fetch("/api/cuenta", {
      cache: "no-store",
      signal: AbortSignal.timeout(SIN_RESPUESTA_MS),
    });
    const { cuenta } = await respuesta.json();
    return cuenta ?? null;
  } catch {
    return null;
  }
}
