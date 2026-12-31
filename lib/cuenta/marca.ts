// Sin `server-only`: la escribe el servidor y la lee el navegador.

/**
 * La cookie que dice que en este equipo hay una cuenta iniciada. Solo sirve para dibujar el ícono sin
 * consultar al servidor en cada página. Nunca decide un permiso: eso lo hace `leerCliente`.
 */
export const MARCA = "hayCuenta33";

/** `cookies`: como las da `document.cookie`. */
export const tieneMarca = (cookies: string): boolean => cookies.split("; ").includes(`${MARCA}=1`);
