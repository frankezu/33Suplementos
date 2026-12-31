"use client";

import { useSyncExternalStore } from "react";
import { MARCA, tieneMarca } from "@/lib/cuenta/marca";

const oyentes = new Set<() => void>();

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  // Se pudo entrar o salir en otra pestaña.
  window.addEventListener("focus", avisar);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("focus", avisar);
  };
}

/** Si en este equipo hay una cuenta iniciada. En el servidor, `false`: las páginas van en caché. */
export function useHayCuenta(): boolean {
  return useSyncExternalStore(
    suscribir,
    () => tieneMarca(document.cookie),
    () => false,
  );
}

/** Al entrar y al salir: el navegador no avisa cuando cambia una cookie. */
export function avisarCuenta(): void {
  oyentes.forEach((avisar) => avisar());
}

/** Cuando el servidor dice que la sesión ya no sirve. */
export function olvidarCuenta(): void {
  document.cookie = `${MARCA}=; path=/; max-age=0`;
  avisarCuenta();
}
