// En orden: el iPhone y el iPad también dicen "Mac", y un iPad puede presentarse como Mac.
const EQUIPOS: [RegExp, string][] = [
  [/iPhone/, "un iPhone"],
  [/iPad/, "un iPad"],
  [/Android/, "un Android"],
  [/Windows/, "una computadora con Windows"],
  [/Macintosh/, "una Mac o un iPad"],
];

/**
 * De qué tipo de equipo se entró, para el mail de aviso. Devuelve siempre uno de estos textos: lo
 * que manda el navegador lo puede escribir cualquiera, y no llega al mail.
 */
export function dispositivo(userAgent: string | null): string {
  const equipo = EQUIPOS.find(([forma]) => forma.test(userAgent ?? ""));
  return equipo ? equipo[1] : "un equipo desconocido";
}
