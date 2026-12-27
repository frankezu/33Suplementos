import { FOCO } from "@/components/layout/foco";
import { cn } from "@/lib/utils";

/** El botón principal del panel. */
export const BOTON_PANEL =
  "flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-accion px-6 font-bold text-texto shadow-boton outline-none hover:bg-accion-fuerte focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

/** Verde, como "Marcar pagado": deja algo confirmado. */
export const BOTON_GUARDAR = cn(BOTON_PANEL, "bg-pagado text-fondo hover:bg-pagado/90");

/** Los demás botones: mismo tamaño, sin el violeta. */
export const BOTON_SECUNDARIO =
  "flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-panel px-4 font-medium text-texto outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

/** Rojo, pero sin llenarlo: el que lo llena es el que confirma. */
export const BOTON_CANCELAR = cn(
  BOTON_SECUNDARIO,
  "bg-cancelado/25 font-bold text-cancelado-claro hover:bg-cancelado/35 hover:brightness-100",
);

/** Para lo que se ve más tenue mientras llega lo nuevo. */
export const TENUE = "transition-opacity duration-150";

/** Un link adentro de un aviso, en su propio renglón. */
export const LINK_EN_AVISO = `flex min-h-11 w-fit items-center font-bold underline underline-offset-4 ${FOCO}`;
