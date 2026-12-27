import { cn } from "@/lib/utils";
import portada from "./alfombra-portada.svg";
import titulo from "./alfombra-titulo.svg";

/** El archivo pone la forma y la luz de cada S; el color, y lo tenue detrás del texto, el fondo. */
const LUGARES = {
  // Adentro de la caja del cubo, con las medidas del archivo: así las S coinciden con él en
  // cualquier ancho. Sobra para todos lados, y lo recorta la sección.
  portada: {
    archivo: portada.src,
    clases:
      "-inset-x-[600%] -top-[250%] -bottom-[100%] mask-size-[100%_100%] bg-linear-to-b from-acento/40 from-[39.4%] to-acento to-[52.7%] lg:bg-linear-to-r lg:from-[38.2%] lg:to-[45%]",
  },
  titulo: {
    archivo: titulo.src,
    clases:
      "inset-0 mask-size-[160.9rem_auto] mask-position-[86%_50%] bg-linear-to-r from-acento/20 from-30% to-acento/42 lg:mask-size-[225rem_auto] lg:from-acento/40 lg:from-40% lg:to-acento lg:to-72%",
  },
};

/**
 * El fondo de S repetidas, que se encienden cerca de un punto. Va detrás del contenido: el bloque
 * que lo lleva necesita `relative isolate overflow-clip`. Los archivos se usan de máscara y se
 * descargan una sola vez para todas las páginas.
 */
export function Alfombra({ donde }: { donde: keyof typeof LUGARES }) {
  const { archivo, clases } = LUGARES[donde];
  const forma = `url(${archivo})`;
  return (
    <div
      aria-hidden
      // Con los dos nombres: sin máscara, un navegador viejo mostraría un bloque violeta liso.
      style={{ maskImage: forma, WebkitMaskImage: forma }}
      className={cn("pointer-events-none absolute -z-10 mask-no-repeat", clases)}
    />
  );
}
