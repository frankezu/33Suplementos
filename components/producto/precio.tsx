import { formatearPesos } from "@/lib/formato";

type PrecioProps = {
  precio: number;
  precioOferta: number | null;
};

/** Precio vigente. Si hay oferta, muestra el normal tachado al lado. */
export function Precio({ precio, precioOferta }: PrecioProps) {
  if (precioOferta === null) {
    return <p className="font-titulo text-lg font-bold">{formatearPesos(precio)}</p>;
  }
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 font-titulo">
      <span className="sr-only">Precio de oferta:</span>
      <span className="text-lg font-bold">{formatearPesos(precioOferta)}</span>
      <span className="sr-only">Precio normal:</span>
      <s className="text-sm text-texto-suave">{formatearPesos(precio)}</s>
    </p>
  );
}
