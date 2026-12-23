import type { TipoEnvase } from "@/lib/catalogo/envase";
import { cn } from "@/lib/utils";
import { Envase } from "./envase";
import { Foto } from "./foto";

type MiniaturaProps = {
  /** Null: se muestra el envase en blanco. */
  foto: string | null;
  envase: { tipo: TipoEnvase; src: string };
  className?: string;
};

/** Cuadrado con la foto o el envase, en las filas de productos y del carrito. */
export function Miniatura({ foto, envase, className }: MiniaturaProps) {
  return (
    <span className={cn("relative flex aspect-square justify-center bg-texto-suave/25", className)}>
      {foto ? (
        <Foto src={foto} alt="" sizes="96px" className="p-1.5" />
      ) : (
        <Envase {...envase} className="my-[7%] h-[86%] drop-shadow-envase" />
      )}
    </span>
  );
}
