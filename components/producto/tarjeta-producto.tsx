"use client";

import { Check, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { envaseConNombre } from "@/lib/catalogo/envase";
import { opcionInicial, type Producto } from "@/lib/catalogo/productos";
import { formatearPesos } from "@/lib/formato";
import { BotonAgregar } from "./boton-agregar";
import { Descuento } from "./descuento";
import { Miniatura } from "./miniatura";

type TarjetaProductoProps = {
  producto: Producto;
  /** Página del producto. */
  href: string;
  /** Ids de las variantes que ya están en el carrito. */
  enCarrito: number[];
  onAgregar: (id: number) => void;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-accion";

/**
 * Tarjeta de la lista: toda la tarjeta lleva a la página del producto, menos el botón, que
 * agrega sin salir. Si hay varias opciones, primero se elige una en la misma tarjeta.
 */
export function TarjetaProducto(props: TarjetaProductoProps) {
  const { producto: p, href, enCarrito, onAgregar, arriba } = props;
  const [eligiendo, setEligiendo] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);

  const opcion = opcionInicial(p);
  const marca = [p.marca, p.submarca].filter(Boolean).join(" ");
  const conOpciones = p.opciones.length > 1;
  const disponibles = p.opciones.filter((o) => o.stock > 0);
  const agregadas = disponibles.filter((o) => enCarrito.includes(o.id));

  function cerrar() {
    // Se redibuja antes de devolver el foco: con las opciones abiertas, el botón está inactivo.
    flushSync(() => setEligiendo(false));
    boton.current?.focus();
  }

  return (
    <article className="relative h-full papel shadow-fila">
      <div inert={eligiendo} className="flex h-full flex-col p-2.5 sm:p-3">
        <div className="relative">
          <Miniatura
            foto={opcion.imagen}
            envase={envaseConNombre({ tamano: opcion.tamano, categoria: p.categoria }, p.id)}
            nombre={p.nombre}
            arriba={arriba}
            sizes="(min-width: 1024px) 250px, (min-width: 640px) 30vw, 45vw"
          />
          {opcion.porcentajeOferta !== null && opcion.stock > 0 && (
            <Descuento porcentaje={opcion.porcentajeOferta} className="absolute top-0 left-0" />
          )}
        </div>

        <div className="mt-3 flex flex-1 flex-col px-0.5 sm:px-1">
          <p className="text-sm leading-tight text-panel">{marca}</p>
          <h3 className="mt-1 font-titulo text-lg leading-tight font-bold tracking-tight sm:text-xl">
            {/* El link se estira sobre toda la tarjeta. */}
            <Link
              href={href}
              className="outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-accion"
            >
              {p.nombre}
            </Link>
          </h3>
          {p.resumen && <p className="mt-1 text-sm text-panel">{p.resumen}</p>}

          <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-3 font-titulo leading-tight">
            {/* Con varios precios, el tachado sería el de una sola opción y confunde. */}
            {opcion.precioOferta !== null && !p.variaPrecio && (
              <>
                <span className="sr-only">Precio normal:</span>
                <s className="text-sm text-panel">{formatearPesos(opcion.precio)}</s>
                <span className="sr-only">Precio de oferta:</span>
              </>
            )}
            {p.variaPrecio && <span className="font-texto text-sm text-panel">Desde</span>}
            <b className="text-2xl tracking-tight">
              {formatearPesos(opcion.precioOferta ?? opcion.precio)}
            </b>
          </p>
        </div>

        <BotonAgregar
          ref={boton}
          producto={[marca, p.nombre, conOpciones ? null : p.comun].filter(Boolean).join(" ")}
          texto={agregadas.length > 0 ? "Agregar otro" : "Agregar"}
          sinStock={disponibles.length === 0}
          agregado={disponibles.length > 0 && agregadas.length === disponibles.length}
          onAgregar={() => (conOpciones ? setEligiendo(true) : onAgregar(opcion.id))}
          className="relative mt-3 h-11 px-2 text-sm sm:text-base"
        />
      </div>

      {eligiendo && (
        <div
          role="group"
          aria-label={`Opciones de ${marca} ${p.nombre}`}
          onKeyDown={(e) => {
            if (e.key === "Escape") cerrar();
          }}
          className="absolute inset-0 flex flex-col papel p-2.5 sm:p-3"
        >
          <div className="flex items-start justify-between gap-2 pl-0.5 sm:pl-1">
            <p className="pt-2 font-titulo text-lg leading-tight font-bold tracking-tight">
              Elegí una opción
            </p>
            <button
              type="button"
              autoFocus
              aria-label="Cerrar opciones"
              onClick={cerrar}
              className={`-mt-0.5 -mr-1 flex size-11 shrink-0 items-center justify-center hover:bg-texto ${FOCO}`}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <ul className="-mx-1 mt-2 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-1">
            {p.opciones.map((o) => {
              const agregada = enCarrito.includes(o.id);
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    disabled={agregada || o.stock === 0}
                    aria-label={`Agregar ${marca} ${p.nombre} ${o.etiqueta} al carrito`}
                    onClick={() => {
                      onAgregar(o.id);
                      cerrar();
                    }}
                    className={`flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 border border-panel/35 px-3 py-1.5 text-left text-sm leading-tight font-medium not-disabled:hover:border-accion not-disabled:hover:bg-texto disabled:cursor-not-allowed disabled:border-dashed disabled:text-panel sm:text-base ${FOCO}`}
                  >
                    {o.etiqueta}
                    {o.stock === 0 ? (
                      <span className="text-sm font-normal">Sin stock</span>
                    ) : agregada ? (
                      <span className="flex items-center gap-1 text-sm font-normal">
                        <Check aria-hidden className="size-4" /> Agregado
                      </span>
                    ) : (
                      p.variaPrecio && (
                        <span className="font-titulo font-bold">
                          {formatearPesos(o.precioOferta ?? o.precio)}
                        </span>
                      )
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}
