/** `giro` es la posición contra la que se mide el próximo cambio de sentido. */
export type Scroll = { bajando: boolean; giro: number };

const CERCA_DE_ARRIBA_PX = 80;
const TEMBLOR_PX = 8;

/** Cambia de sentido solo si se vuelve más de 8 px, para que un dedo que tiembla no cuente. */
export function seguirScroll({ bajando, giro }: Scroll, y: number): Scroll {
  // Incluye el rebote de iPhone, que da posiciones negativas.
  if (y < CERCA_DE_ARRIBA_PX) return { bajando: false, giro: y };
  const sigue = bajando ? y > giro : y < giro;
  if (sigue) return { bajando, giro: y };
  if (Math.abs(y - giro) > TEMBLOR_PX) return { bajando: !bajando, giro: y };
  return { bajando, giro };
}
