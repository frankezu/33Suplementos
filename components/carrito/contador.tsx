import { Minus, Plus } from "lucide-react";
import type { Ref } from "react";
import { cn } from "@/lib/utils";

type ContadorProps = {
  /** Nombre completo, para lectores de pantalla. */
  producto: string;
  cantidad: number;
  puedeSumar: boolean;
  /** Con 0, se quita del carrito. */
  onCambiar: (cantidad: number, evento: React.MouseEvent) => void;
  ref?: Ref<HTMLDivElement>;
  refSumar?: Ref<HTMLButtonElement>;
  className?: string;
};

const BOTON =
  "flex size-11 shrink-0 items-center justify-center rounded-lg border border-texto-suave/80 touch-manipulation outline-none hover:bg-nicho focus-visible:ring-3 focus-visible:ring-accion aria-disabled:cursor-not-allowed aria-disabled:opacity-40 [&_svg]:size-4";

/** − cantidad +. En el carrito y en la lista de productos. */
export function Contador(props: ContadorProps) {
  const { producto, cantidad, puedeSumar, onCambiar, ref, refSumar, className } = props;
  return (
    <div ref={ref} className={cn("flex items-center gap-1", className)}>
      <button
        type="button"
        className={BOTON}
        aria-label={
          cantidad === 1 ? `Quitar ${producto} del carrito` : `Restar uno de ${producto}`
        }
        onClick={(e) => onCambiar(cantidad - 1, e)}
      >
        <Minus aria-hidden />
      </button>
      <span className="w-9 text-center font-bold select-none" aria-label={`Cantidad: ${cantidad}`}>
        {cantidad}
      </span>
      {/* aria-disabled y no disabled: al llegar al máximo, conserva el foco. */}
      <button
        ref={refSumar}
        type="button"
        className={BOTON}
        aria-label={`Sumar uno de ${producto}`}
        aria-disabled={!puedeSumar}
        onClick={(e) => {
          if (puedeSumar) onCambiar(cantidad + 1, e);
        }}
      >
        <Plus aria-hidden />
      </button>
    </div>
  );
}
