import { formatearPesos } from "@/lib/formato";

type EtiquetaPrecioProps = {
  texto: string;
  precio: number;
  /** Null si no está en oferta. */
  precioOferta: number | null;
};

/** El cartelito blanco que va en el frente de la repisa. */
export function EtiquetaPrecio({ texto, precio, precioOferta }: EtiquetaPrecioProps) {
  return (
    <span className="flex h-full flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-texto px-3 py-2.5 text-fondo shadow-base sm:px-4">
      <span className="text-sm leading-tight">{texto}</span>
      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-titulo leading-none">
        {precioOferta !== null && (
          <>
            <span className="sr-only">Precio normal:</span>
            <s className="text-sm text-panel">{formatearPesos(precio)}</s>
            <span className="sr-only">Precio de oferta:</span>
          </>
        )}
        <b className="text-2xl tracking-tight sm:text-3xl">
          {formatearPesos(precioOferta ?? precio)}
        </b>
      </span>
    </span>
  );
}
