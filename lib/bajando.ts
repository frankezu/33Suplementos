/** `giro` es la posición contra la que se mide el próximo cambio de sentido. */
export type Scroll = { bajando: boolean; giro: number };

const CERCA_DE_ARRIBA_PX = 80;
const TEMBLOR_PX = 8;

/** Cambia de sentido solo si se vuelve más de 8 px, para que un dedo que tiembla no cuente. */
export function seguirScroll({ bajando, giro }: Scroll, posicion: number): Scroll {
  // El rebote de iPhone da posiciones negativas: no es subir.
  const y = Math.max(0, posicion);
  // Cerca de arriba no se empieza a bajar; el que ya bajaba, o recién entra, sigue la regla común.
  if (!bajando && y < CERCA_DE_ARRIBA_PX) return { bajando, giro: y };
  const sigue = bajando ? y > giro : y < giro;
  if (sigue) return { bajando, giro: y };
  if (Math.abs(y - giro) > TEMBLOR_PX) return { bajando: !bajando, giro: y };
  return { bajando, giro };
}
