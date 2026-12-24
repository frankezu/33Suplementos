import type { TipoEnvase } from "@/lib/catalogo/envase";
import { cn } from "@/lib/utils";
import { Envase } from "./envase";
import { Foto } from "./foto";

type MiniaturaProps = {
  /** Null: se muestra el envase en blanco. */
  foto: string | null;
  envase: { tipo: TipoEnvase; src: string };
  /** Para escribirlo en el envase. Sin nombre, queda en blanco. */
  nombre?: string;
  /** Ancho en pantalla, si es más grande que en el carrito. */
  sizes?: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
  className?: string;
};

/** Cuadrado con la foto o el envase, en la lista de productos y en el carrito. */
export function Miniatura({ foto, envase, nombre, sizes = "96px", arriba, className }: MiniaturaProps) {
  return (
    <span className={cn("relative flex aspect-square justify-center bg-texto-suave/25", className)}>
      {foto ? (
        <Foto src={foto} alt="" sizes={sizes} arriba={arriba} className="p-1.5" />
      ) : (
        <Envase
          {...envase}
          nombre={nombre}
          arriba={arriba}
          className="my-[7%] h-[86%] drop-shadow-envase"
        />
      )}
    </span>
  );
}
