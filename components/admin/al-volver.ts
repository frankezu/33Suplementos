const ESPERA_MS = 10_000;

/**
 * Llama a `actualizar` cada vez que se vuelve a la pestaña o al celular, pero no más de una vez
 * cada 10 segundos. Devuelve cómo dejar de hacerlo.
 */
export function alVolver(actualizar: () => void): () => void {
  let ultima = -Infinity;

  function revisar() {
    if (document.visibilityState !== "visible" || Date.now() - ultima < ESPERA_MS) return;
    ultima = Date.now();
    actualizar();
  }

  document.addEventListener("visibilitychange", revisar);
  return () => document.removeEventListener("visibilitychange", revisar);
}
