// Aparte de `accion.ts`, que es solo del servidor: el navegador también lo compara.
export const SIN_SESION =
  "Se cerró tu sesión. Entrá de nuevo en otra pestaña y volvé a guardar: lo que escribiste sigue acá.";

/** En el stock el número vuelve atrás: no hay nada escrito que siga ahí. */
export const SIN_SESION_STOCK = "Se cerró tu sesión. Entrá de nuevo y repetí el cambio.";

/** La foto no queda elegida, y el error sigue a la vista después de guardar. */
export const SIN_SESION_FOTO =
  "Se cerró tu sesión. Entrá de nuevo en otra pestaña y volvé a elegir la foto.";

/** En "Cerrar las demás sesiones" no se guarda nada. Puede haberlas cerrado antes otra persona. */
export const SIN_SESION_CIERRE =
  "Se cerró tu sesión. Entrá de nuevo en otra pestaña y volvé a cerrar las demás.";
