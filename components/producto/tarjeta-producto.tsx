"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AgregarOContar } from "@/components/carrito/agregar-o-contar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import {
  descuentoDe,
  disponibles,
  nombreConSubmarca,
  opcionInicial,
  type Producto,
} from "@/lib/catalogo/productos";
import { formatearPesos } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { BASE, BotonAgregar, COLORES } from "./boton-agregar";
import { Descuento } from "./descuento";
import { Miniatura } from "./miniatura";
import { OpcionesTarjeta } from "./opciones-tarjeta";

type TarjetaProductoProps = {
  producto: Producto;
  /** Página del producto. */
  href: string;
  /** Unidades en el carrito, por id de variante. */
  cantidades: Record<number, number>;
  onAgregar: (id: number) => void;
  onCambiar: (id: number, cantidad: number) => void;
  /** Para pedir aviso si está agotado. Null si la tienda no tiene WhatsApp cargado. */
  linkAviso: string | null;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
};

/** Por encima del link, que ocupa toda la tarjeta. */
const BOTON = "relative mt-3 h-11 px-2 text-sm sm:text-base";

/** El verde de los botones de WhatsApp: no compite con "Agregar". */
const AVISO = "bg-whatsapp text-fondo hover:bg-whatsapp/90 focus-visible:ring-accion";

/**
 * Tarjeta de la lista: toda la tarjeta lleva a la página del producto, menos el botón, que
 * agrega sin salir. Si hay varias opciones, se eligen y se cuentan en la misma tarjeta.
 */
export function TarjetaProducto(props: TarjetaProductoProps) {
  const { producto: p, href, cantidades, onAgregar, onCambiar, linkAviso, arriba } = props;
  const [eligiendo, setEligiendo] = useState(false);
  const tarjeta = useRef<HTMLElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const cerrarOpciones = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLAnchorElement>(null);

  const opcion = opcionInicial(p);
  const sinStock = disponibles(p).length === 0;
  // Sin stock no hay panel: el contador es el de lo que haya quedado en el carrito.
  const enCarrito = sinStock ? p.opciones.find((o) => cantidades[o.id]) : undefined;
  const contada = enCarrito ?? opcion;
  const cantidad = cantidades[contada.id] ?? 0;
  const unidades = p.opciones.reduce((suma, o) => suma + (cantidades[o.id] ?? 0), 0);
  // En la lista, la submarca acompaña al nombre: es lo que distingue productos de una marca.
  const nombre = nombreConSubmarca(p);
  // Entre varias agotadas, la tarjeta tiene que decir cuál cuenta el contador.
  const detalle = enCarrito && p.opciones.length > 1 ? enCarrito.etiqueta : p.resumen;
  const completo = [p.marca, nombre, detalle].filter(Boolean).join(" ");
  const descuento = descuentoDe(p);

  // Se redibuja antes de mover el foco: lo que está tapado no lo puede recibir.
  function abrir(evento: React.MouseEvent) {
    frenarDobleToque(evento);
    flushSync(() => setEligiendo(true));
    cerrarOpciones.current?.focus({ preventScroll: true });
    tarjeta.current?.scrollIntoView({ block: "nearest" });
  }
  function cerrar() {
    flushSync(() => setEligiendo(false));
    boton.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!eligiendo) return;
    function tocar(evento: MouseEvent) {
      if (evento.composedPath().includes(tarjeta.current!)) return;
      frenarDobleToque(evento);
      setEligiendo(false);
    }
    function teclear(evento: KeyboardEvent) {
      if (evento.key === "Escape") cerrar();
    }
    // En la captura: si el toque abre otra tarjeta, esta se cierra antes de que aquella se
    // acomode en la pantalla.
    document.addEventListener("click", tocar, true);
    document.addEventListener("keydown", teclear);
    // Safari de iOS no avisa un toque en una zona vacía si solo escucha `document`.
    const contenido = tarjeta.current?.closest("main");
    const nada = () => {};
    contenido?.addEventListener("click", nada);
    return () => {
      document.removeEventListener("click", tocar, true);
      document.removeEventListener("keydown", teclear);
      contenido?.removeEventListener("click", nada);
    };
  }, [eligiendo]);

  return (
    // El frente y las opciones comparten la celda: la tarjeta crece si hay muchas opciones.
    <article
      ref={tarjeta}
      className="relative grid h-full scroll-mt-20 scroll-mb-24 grid-cols-1 papel shadow-fila lg:scroll-mt-24 lg:scroll-mb-6"
    >
      <div
        inert={eligiendo}
        className={cn("col-start-1 row-start-1 flex flex-col p-2.5 sm:p-3", eligiendo && "invisible")}
      >
        <div className="relative">
          <Miniatura
            foto={opcion.imagen}
            marca={p.marca}
            nombre={nombre}
            arriba={arriba}
            sizes="(min-width: 1024px) 250px, (min-width: 640px) 30vw, 45vw"
            className={cn(sinStock && "opacity-60")}
          />
          {descuento && <Descuento {...descuento} className="absolute top-0 left-0" />}
          {sinStock && (
            <span className="absolute top-0 left-0 bg-panel px-2 py-1 font-titulo leading-none font-bold text-texto">
              Sin stock
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-1 flex-col px-0.5 sm:px-1">
          <h3 className="font-titulo font-bold tracking-tight">
            {/* El link se estira sobre toda la tarjeta. El anillo cae afuera, sobre el fondo. */}
            <Link
              ref={titulo}
              href={href}
              className="group outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-texto-suave"
            >
              <span className="block text-base leading-tight">{p.marca}</span>{" "}
              <span className="mt-1 line-clamp-3 text-lg leading-tight group-hover:underline sm:text-xl">
                {nombre}
              </span>
            </Link>
          </h3>
          {detalle && <p className="mt-1 text-sm text-panel">{detalle}</p>}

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
            <b className={sinStock ? "text-lg text-panel" : "text-2xl tracking-tight"}>
              {formatearPesos(opcion.precioOferta ?? opcion.precio)}
            </b>
          </p>
        </div>

        {p.eleccion ? (
          <button
            ref={boton}
            type="button"
            aria-expanded={eligiendo}
            aria-label={
              unidades > 0
                ? `${unidades} en el carrito: cambiar ${p.marca} ${nombre}`
                : `Elegir ${p.eleccion} de ${p.marca} ${nombre}`
            }
            onClick={abrir}
            className={cn(BASE, unidades > 0 ? COLORES.claro.link : COLORES.claro.boton, BOTON)}
          >
            {unidades > 0 ? `${unidades} en el carrito` : `Elegir ${p.eleccion}`}
          </button>
        ) : (
          <AgregarOContar
            producto={completo}
            cantidad={cantidad}
            puedeSumar={cantidad < contada.stock}
            onAgregar={() => onAgregar(contada.id)}
            onCambiar={(nueva) => onCambiar(contada.id, nueva)}
            respaldo={titulo}
            className="relative mt-3 justify-between"
          >
            {(ref, agregar) =>
              sinStock && linkAviso ? (
                <a
                  ref={ref}
                  href={linkAviso}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Avisame por WhatsApp cuando vuelva ${p.marca} ${nombre}`}
                  className={cn(BASE, AVISO, BOTON)}
                >
                  <IconoWhatsApp /> Avisame
                </a>
              ) : (
                <BotonAgregar
                  ref={ref}
                  producto={completo}
                  sinStock={sinStock}
                  agregado={false}
                  onAgregar={agregar}
                  className={BOTON}
                />
              )
            }
          </AgregarOContar>
        )}
      </div>

      {eligiendo && (
        <OpcionesTarjeta
          producto={p}
          cantidades={cantidades}
          onAgregar={onAgregar}
          onCambiar={onCambiar}
          onCerrar={(evento) => {
            frenarDobleToque(evento);
            cerrar();
          }}
          refCerrar={cerrarOpciones}
          className="relative col-start-1 row-start-1"
        />
      )}
    </article>
  );
}
