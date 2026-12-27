import { FOCO } from "@/components/layout/foco";
import { cn } from "@/lib/utils";

/** Lo que comparten todos los botones del panel. */
const BOTON =
  "flex min-h-11 items-center justify-center gap-2 rounded-lg py-2 outline-none focus-visible:ring-3 focus-visible:ring-accion focus-visible:ring-offset-2 focus-visible:ring-offset-fondo disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

/** En el teléfono, todo el ancho; en la computadora, lo que pida el texto. */
const ANCHO = "w-full sm:w-auto sm:min-w-44 sm:self-start";

/** Para un botón que mide lo que su texto también en el teléfono. */
export const ANCHO_TEXTO = "w-auto self-start sm:min-w-0";

/** El botón principal del panel. */
export const BOTON_PANEL = cn(BOTON, ANCHO, "bg-accion px-6 font-bold text-tiza hover:bg-accion-fuerte");

/** Verde, como "Marcar pagado": deja algo confirmado. */
export const BOTON_GUARDAR = cn(BOTON_PANEL, "bg-pagado hover:bg-pagado/90");

/** Los demás botones: con borde, sin llenar. */
export const BOTON_SECUNDARIO = cn(
  BOTON,
  ANCHO,
  "border border-campo bg-estante px-4 font-medium text-texto hover:bg-panel",
);

/** Sin fondo ni borde, del ancho de su texto: para lo que acompaña. */
export const BOTON_LIVIANO = cn(BOTON, "w-fit px-2 font-medium text-texto hover:bg-panel");

/** Rojo, pero sin llenarlo: el que lo llena es el que confirma. */
export const BOTON_CANCELAR = cn(BOTON_LIVIANO, "font-bold text-cancelado hover:bg-cancelado-hondo");

/** Cada bloque del panel. */
export const TARJETA = "flex flex-col gap-4 border border-tarjeta bg-estante p-4";

export const TITULO_BLOQUE = "font-titulo text-lg font-bold";

/** Para lo que se ve más tenue mientras llega lo nuevo. */
export const TENUE = "transition-opacity duration-150";

/** Un link adentro de un aviso, en su propio renglón. */
export const LINK_EN_AVISO = `flex min-h-11 w-fit items-center font-bold underline underline-offset-4 ${FOCO}`;
