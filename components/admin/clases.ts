import { FOCO } from "@/components/layout/foco";

/** El botón principal del panel. */
export const BOTON_PANEL =
  "flex h-12 w-full items-center justify-center rounded-lg bg-accion px-6 font-bold text-texto shadow-boton outline-none hover:bg-accion-fuerte focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50";

/** Los demás botones: mismo tamaño, sin el violeta. */
export const BOTON_SECUNDARIO =
  "flex h-12 w-full items-center justify-center rounded-lg bg-panel px-4 font-medium text-texto outline-none hover:brightness-110 focus-visible:ring-3 focus-visible:ring-texto-suave disabled:cursor-not-allowed disabled:opacity-50";

/** Un link adentro de un aviso, en su propio renglón. */
export const LINK_EN_AVISO = `flex min-h-11 w-fit items-center font-bold underline underline-offset-4 ${FOCO}`;
