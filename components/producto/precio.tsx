import { formatearPesos } from "@/lib/formato";

type PrecioProps = {
  precio: number;
  precioOferta: number | null;
};

/** Precio vigente, en grande. Si hay oferta, muestra el normal tachado arriba. */
export function Precio({ precio, precioOferta }: PrecioProps) {
  return (
    <p className="flex flex-col font-titulo leading-tight">
      {precioOferta !== null && (
        <>
          <span className="sr-only">Precio normal:</span>
          <s className="text-sm text-texto-suave">{formatearPesos(precio)}</s>
          <span className="sr-only">Precio de oferta:</span>
        </>
      )}
      <span className="text-2xl font-bold">{formatearPesos(precioOferta ?? precio)}</span>
    </p>
  );
}
