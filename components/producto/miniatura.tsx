import { cn } from "@/lib/utils";
import { Envase } from "./envase";
import { Foto } from "./foto";

type MiniaturaProps = {
  /** Null: se muestra el pote. */
  foto: string | null;
  /** Para escribirlo en el pote. Sin nombre, queda en blanco. */
  nombre?: string;
  /** Va en el pote, arriba del nombre. */
  marca?: string;
  /** Ancho en pantalla, si es más grande que en el carrito. */
  sizes?: string;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
  className?: string;
};

/** Cuadrado con la foto o el pote, en la lista de productos y en el carrito. */
export function Miniatura(props: MiniaturaProps) {
  const { foto, nombre, marca, sizes = "96px", arriba, className } = props;
  return (
    <span
      className={cn(
        "relative flex aspect-square justify-center bg-texto-suave/25",
        className,
        // El fondo lila es solo del pote: a una foto la tiñe.
        foto && "bg-transparent",
      )}
    >
      {foto ? (
        <Foto src={foto} alt="" sizes={sizes} arriba={arriba} className="p-1.5" />
      ) : (
        <Envase
          nombre={nombre}
          marca={marca}
          arriba={arriba}
          className="my-auto h-[84%] drop-shadow-envase"
        />
      )}
    </span>
  );
}
