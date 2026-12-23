import { Minus, Plus, Trash2 } from "lucide-react";
import { Miniatura } from "@/components/producto/miniatura";
import type { TipoEnvase } from "@/lib/catalogo/envase";
import { formatearPesos } from "@/lib/formato";

type LineaCarritoProps = {
  titulo: string;
  foto: string | null;
  /** Null si el producto ya no existe: no se sabe qué envase tiene. */
  envase: { tipo: TipoEnvase; src: string } | null;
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
const CANTIDAD = `flex size-11 items-center justify-center border border-panel/35 hover:bg-texto disabled:cursor-not-allowed disabled:opacity-40 [&_svg]:size-4 ${FOCO}`;

export function LineaCarrito(p: LineaCarritoProps) {
  return (
    <li className="grid grid-cols-[4.5rem_1fr] gap-x-4 papel p-2.5 pr-4 shadow-fila sm:grid-cols-[6rem_1fr] sm:gap-x-6 sm:p-3 sm:pr-5">
      {p.envase ? <Miniatura foto={p.foto} envase={p.envase} className="self-start" /> : <span />}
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              className={CANTIDAD}
              aria-label={`Restar uno de ${p.titulo}`}
              onClick={() => p.onCambiar(p.cantidad - 1)}
            >
              <Minus aria-hidden />
            </button>
            <span className="w-9 text-center font-bold" aria-label={`Cantidad: ${p.cantidad}`}>
              {p.cantidad}
            </span>
            <button
              type="button"
              className={CANTIDAD}
              aria-label={`Sumar uno de ${p.titulo}`}
              disabled={!p.puedeSumar}
              onClick={() => p.onCambiar(p.cantidad + 1)}
            >
              <Plus aria-hidden />
            </button>
          </div>
          <button
            type="button"
            className={`-mr-2 flex h-11 items-center gap-1.5 px-2 text-sm text-panel hover:text-fondo [&_svg]:size-4 ${FOCO}`}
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
