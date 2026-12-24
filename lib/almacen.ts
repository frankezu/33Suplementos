type Almacen = {
  /** Null si todavía no se guardó nada. */
  leer: () => string | null;
  guardar: (texto: string) => void;
};

/**
 * Un texto guardado en el navegador. Si el navegador lo impide (datos del sitio bloqueados,
 * sin espacio), queda en memoria hasta que se recargue la página.
 */
export function crearAlmacen(tipo: "localStorage" | "sessionStorage", clave: string): Almacen {
  // Solo tiene valor si lo último no se pudo guardar.
  let memoria: string | null = null;

  return {
    leer() {
      if (memoria !== null) return memoria;
      try {
        return globalThis[tipo].getItem(clave);
      } catch {
        return null;
      }
    },
    guardar(texto) {
      try {
        globalThis[tipo].setItem(clave, texto);
        memoria = null;
      } catch {
        memoria = texto;
      }
    },
  };
}
