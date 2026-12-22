import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatearPesos } from "@/lib/formato";

type LineaCarritoProps = {
  titulo: string;
  cantidad: number;
  /** Null si el producto ya no se puede comprar. */
  subtotal: number | null;
  /** Aviso cuando no está disponible o no alcanza el stock. */
  aviso: string | null;
  puedeSumar: boolean;
  onCambiar: (cantidad: number) => void;
  onQuitar: () => void;
};

export function LineaCarrito(p: LineaCarritoProps) {
  return (
    <li className="flex flex-col gap-2 bg-panel/40 p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{p.titulo}</p>
        {p.subtotal !== null && (
          <p className="font-titulo font-bold">{formatearPesos(p.subtotal)}</p>
        )}
      </div>
      {p.aviso && <p className="text-sm text-destructive">{p.aviso}</p>}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            className="size-11"
            aria-label={`Restar uno de ${p.titulo}`}
            onClick={() => p.onCambiar(p.cantidad - 1)}
          >
            <Minus aria-hidden />
          </Button>
          <span className="w-9 text-center" aria-label={`Cantidad: ${p.cantidad}`}>
            {p.cantidad}
          </span>
          <Button
            variant="outline"
            className="size-11"
            aria-label={`Sumar uno de ${p.titulo}`}
            disabled={!p.puedeSumar}
            onClick={() => p.onCambiar(p.cantidad + 1)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
        <Button
          variant="ghost"
          className="h-11 text-texto-suave"
          aria-label={`Quitar ${p.titulo}`}
          onClick={p.onQuitar}
        >
          <Trash2 aria-hidden /> Quitar
        </Button>
      </div>
    </li>
  );
}
