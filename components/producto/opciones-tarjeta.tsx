import { X } from "lucide-react";
import type { Ref } from "react";
import { AgregarOContar } from "@/components/carrito/agregar-o-contar";
import { nombreConSubmarca, type Producto } from "@/lib/catalogo/productos";
import { formatearPesos } from "@/lib/formato";

type OpcionesTarjetaProps = {
  producto: Producto;
  /** Unidades en el carrito, por id de variante. */
  cantidades: Record<number, number>;
  onAgregar: (id: number) => void;
  onCambiar: (id: number, cantidad: number) => void;
  onCerrar: (evento: React.MouseEvent) => void;
  refCerrar: Ref<HTMLButtonElement>;
  className?: string;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-accion";

/** La misma letra que las opciones en la página del producto. En el celular más angosto se achica:
    si el nombre pasa a otro renglón, al agregar se corre lo de abajo. */
const TAMANO = "text-[clamp(0.6875rem,3.3vw,0.75rem)] sm:text-[0.8125rem]";
const ETIQUETA = `letra-boton ${TAMANO}`;

const PEDIDO = {
  sabor: "Elegí el sabor",
  tamaño: "Elegí el tamaño",
  opción: "Elegí una opción",
};

/** Sabores o tamaños de un producto, dentro de su tarjeta. Cada uno se agrega y se cuenta aparte. */
export function OpcionesTarjeta(props: OpcionesTarjetaProps) {
  const { producto: p, cantidades, onAgregar, onCambiar, onCerrar, refCerrar, className } = props;
  const nombre = nombreConSubmarca(p);

  return (
    <div
      role="group"
      aria-label={`Opciones de ${p.marca} ${nombre}`}
      className={`flex flex-col p-2.5 sm:p-3 ${className}`}
    >
      <div className="flex items-start justify-between gap-1 pl-0.5 sm:pl-1">
        <h3 className="pt-1 font-titulo font-bold tracking-tight">
          <span className="block text-sm leading-tight sm:text-base">{p.marca}</span>{" "}
          <span className="block text-base leading-tight sm:text-lg">{nombre}</span>
        </h3>
        <button
          ref={refCerrar}
          type="button"
          aria-label="Cerrar opciones"
          onClick={onCerrar}
          className={`-mt-1 -mr-1.5 flex size-11 shrink-0 items-center justify-center hover:bg-nicho ${FOCO}`}
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <p className="mt-1 pl-0.5 text-sm text-texto-suave sm:pl-1">{PEDIDO[p.eleccion ?? "opción"]}</p>
      <ul className="mt-2 flex flex-col gap-2">
        {p.opciones.map((o) => {
          const cantidad = cantidades[o.id] ?? 0;
          const sinStock = o.stock === 0 && <span className={`letra-menu ${TAMANO}`}>Fuera de stock</span>;
          return (
            // El alto mínimo es el del contador: al agregar, lo de abajo no se corre bajo el dedo.
            <li key={o.id} className="flex min-h-16 flex-col justify-between gap-0.5">
              {cantidad > 0 && (
                <p className="flex flex-wrap justify-between gap-x-2 px-0.5 text-sm leading-tight font-medium sm:text-base">
                  <span className={ETIQUETA}>{o.etiqueta}</span> {sinStock}
                </p>
              )}
              <AgregarOContar
                producto={`${p.marca} ${nombre} ${o.etiqueta}`}
                cantidad={cantidad}
                puedeSumar={cantidad < o.stock}
                onAgregar={() => onAgregar(o.id)}
                onCambiar={(nueva) => onCambiar(o.id, nueva)}
                className="justify-between"
              >
                {(ref, agregar) => (
                  <button
                    ref={ref}
                    type="button"
                    aria-disabled={o.stock === 0}
                    onClick={(e) => {
                      if (o.stock > 0) agregar(e);
                    }}
                    className={`relative flex flex-1 flex-wrap content-center items-center justify-between gap-x-2 contorno-boton px-1.5 py-0.5 text-left text-sm leading-tight font-medium not-aria-disabled:hover:[--contorno:var(--accion)] not-aria-disabled:hover:bg-nicho aria-disabled:cursor-not-allowed aria-disabled:border-dashed aria-disabled:text-texto-suave sm:px-3 sm:py-1.5 sm:text-base ${FOCO}`}
                  >
                    <span className={ETIQUETA}>
                      <span className="sr-only">Agregar </span>
                      {o.etiqueta}
                    </span>
                    {sinStock ||
                      ((p.variaPrecio || o.precioOferta !== null) && (
                        <span className="flex flex-wrap items-baseline gap-x-1.5 font-titulo">
                          {o.precioOferta !== null && (
                            <>
                              <span className="sr-only">Precio normal:</span>
                              <s className="text-sm font-normal text-texto-suave">
                                {formatearPesos(o.precio)}
                              </s>
                              <span className="sr-only">Precio de oferta:</span>
                            </>
                          )}
                          <b>{formatearPesos(o.precioOferta ?? o.precio)}</b>
                        </span>
                      ))}
                  </button>
                )}
              </AgregarOContar>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
