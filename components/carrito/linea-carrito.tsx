import { Trash2 } from "lucide-react";
import { Miniatura } from "@/components/producto/miniatura";
import { formatearPesos } from "@/lib/formato";
import { Contador } from "./contador";

type LineaCarritoProps = {
  titulo: string;
  foto: string | null;
  cantidad: number;
  /** Null si el producto ya no se puede comprar. */
  subtotal: number | null;
  /** Aviso cuando no está disponible o no alcanza el stock. */
  aviso: string | null;
  puedeSumar: boolean;
  onCambiar: (cantidad: number) => void;
  onQuitar: () => void;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-accion";

export function LineaCarrito(p: LineaCarritoProps) {
  return (
    <li className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 papel p-2.5 pr-4 shadow-fila sm:grid-cols-[6rem_1fr] sm:gap-x-6 sm:p-3 sm:pr-5">
      <Miniatura foto={p.foto} className="self-start" />
      <div className="flex flex-col justify-between gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="min-w-0 flex-1 basis-44 font-titulo text-lg leading-tight font-bold tracking-tight">
            {p.titulo}
          </p>
          {p.subtotal !== null && (
            <p className="font-titulo text-2xl leading-tight font-bold tracking-tight">
              {formatearPesos(p.subtotal)}
            </p>
          )}
        </div>
        {p.aviso && <p className="text-sm font-medium text-aviso">{p.aviso}</p>}
        <div className="flex flex-wrap items-center justify-between">
          <Contador
            producto={p.titulo}
            cantidad={p.cantidad}
            puedeSumar={p.puedeSumar}
            onCambiar={p.onCambiar}
          />
          <button
            type="button"
            className={`-mr-2 letra-menu flex h-11 items-center gap-1.5 px-2 text-[0.8125rem] text-texto-suave hover:text-texto [&_svg]:size-4 ${FOCO}`}
            aria-label={`Quitar ${p.titulo}`}
            onClick={p.onQuitar}
          >
            <Trash2 aria-hidden /> Quitar
          </button>
        </div>
      </div>
    </li>
  );
}
