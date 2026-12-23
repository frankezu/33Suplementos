import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { medida } from "@/lib/catalogo/envase";
import { opcionInicial, type Producto } from "@/lib/catalogo/productos";
import { formatearPesos } from "@/lib/formato";
import { Descuento } from "./descuento";
import { Foto } from "./foto";

type FilaProductoProps = {
  producto: Producto;
  /** Página del producto. */
  href: string;
};

/** Lo justo para reconocer el producto y su precio. El resto está en su página. */
export function FilaProducto({ producto: p, href }: FilaProductoProps) {
  const opcion = opcionInicial(p);
  const sinStock = opcion.stock === 0;

  return (
    <Link
      href={href}
      className="group grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-1 bg-texto p-2.5 pr-4 text-fondo outline-none hover:bg-nicho focus-visible:ring-3 focus-visible:ring-texto-suave sm:grid-cols-[6rem_1fr_auto_auto] sm:gap-x-6 sm:p-3 sm:pr-6 lg:grid-cols-[6rem_1.3fr_1fr_15rem_auto] lg:gap-x-8"
    >
      <span className="relative row-span-2 flex aspect-square items-center justify-center bg-nicho sm:row-span-1">
        {opcion.imagen ? (
          <Foto src={opcion.imagen} alt="" sizes="96px" className="p-1.5" />
        ) : (
          <span
            aria-hidden
            className="px-1 text-center font-titulo text-xl leading-none font-bold tracking-tight text-accion-fuerte sm:text-2xl"
          >
            {medida(opcion.tamano) ?? p.nombre}
          </span>
        )}
      </span>

      <span className="self-end sm:self-center">
        <span className="block text-sm text-panel">
          {[p.marca, p.submarca].filter(Boolean).join(" ")}
        </span>
        <span className="block font-titulo text-xl leading-tight font-bold tracking-tight sm:text-2xl">
          {p.nombre}
        </span>
      </span>

      <span className="hidden text-panel lg:block">{p.resumen}</span>

      <span className="col-start-2 flex flex-wrap items-baseline gap-x-2 self-start font-titulo sm:col-start-auto sm:justify-end sm:self-center">
        {sinStock ? (
          <span className="text-lg font-bold text-panel">Sin stock</span>
        ) : (
          <>
            {opcion.porcentajeOferta !== null && (
              <Descuento porcentaje={opcion.porcentajeOferta} className="self-center text-sm" />
            )}
            {p.variaPrecio && <span className="font-texto text-sm text-panel">Desde</span>}
            <b className="text-2xl leading-tight tracking-tight sm:text-3xl">
              {formatearPesos(opcion.precioOferta ?? opcion.precio)}
            </b>
          </>
        )}
      </span>

      <ArrowRight
        aria-hidden
        className="hidden text-accion transition-transform group-hover:translate-x-1 motion-reduce:transition-none sm:block"
      />
    </Link>
  );
}
