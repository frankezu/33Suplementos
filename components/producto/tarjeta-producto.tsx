"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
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
  /** Para consultar si está agotado. Null si la tienda no tiene WhatsApp cargado. */
  linkStock: string | null;
  /** Se ve apenas se abre la página: se carga sin esperar. */
  arriba?: boolean;
};

/** Por encima del link, que ocupa toda la tarjeta. */
const BOTON = "relative mt-3 h-11";

/** La letra de la marca es más ancha: así entra "Elegir tamaño" en un celular chico. */
const LETRA = "px-1 whitespace-normal text-[clamp(0.75rem,3.35vw,0.8125rem)] leading-tight sm:text-[0.9375rem]";

/** Comparte el lugar del botón con el ícono de WhatsApp: entra en un renglón desde 360 px. */
const AGOTADO =
  "h-11 min-w-0 flex-1 px-0 text-center text-[clamp(0.6875rem,3vw,0.8125rem)] leading-tight whitespace-normal md:text-[0.9375rem]";

/**
 * Tarjeta de la lista: toda la tarjeta lleva a la página del producto, menos el botón, que
 * agrega sin salir. Si hay varias opciones, se eligen y se cuentan en la misma tarjeta.
 */
export function TarjetaProducto(props: TarjetaProductoProps) {
  const { producto: p, href, cantidades, onAgregar, onCambiar, linkStock, arriba } = props;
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
  const ultimaPalabra = nombre.lastIndexOf(" ") + 1;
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
      className="relative grid h-full scroll-mt-32 scroll-mb-24 grid-cols-1 papel shadow-fila lg:scroll-mb-6"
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
          {/* Sin nada en el carrito lo dice lo que va en el lugar del botón. */}
          {enCarrito && (
            <span className="absolute top-0 left-0 bg-panel px-2 py-1 font-titulo leading-none font-bold text-tiza">
              Fuera de stock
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
                {nombre.slice(0, ultimaPalabra)}
                {/* La flecha avisa que se abre. Va pegada a la última palabra: nunca queda sola en un
                    renglón. En los celulares más angostos no entra al lado de una palabra larga. */}
                <span className="whitespace-nowrap">
                  {nombre.slice(ultimaPalabra)}
                  <ChevronRight
                    aria-hidden
                    strokeWidth={2.5}
                    className="ml-0.5 hidden size-4.5 align-[-0.15em] text-texto-suave min-[360px]:inline-block"
                  />
                </span>
              </span>
            </Link>
          </h3>
          {detalle && <p className="mt-1 text-sm text-texto-suave">{detalle}</p>}

          <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-3 font-titulo leading-tight">
            {/* Con varios precios, el tachado sería el de una sola opción y confunde. */}
            {opcion.precioOferta !== null && !p.variaPrecio && (
              <>
                <span className="sr-only">Precio normal:</span>
                <s className="text-sm text-texto-suave">{formatearPesos(opcion.precio)}</s>
                <span className="sr-only">Precio de oferta:</span>
              </>
            )}
            {p.variaPrecio && <span className="font-texto text-sm text-texto-suave">Desde</span>}
            <b className={sinStock ? "text-lg text-texto-suave" : "text-2xl tracking-tight"}>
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
            // De contorno y con flecha: abre las opciones, no agrega. El lleno, con el carrito, agrega.
            className={cn(
              BASE,
              COLORES.link,
              BOTON,
              LETRA,
              "gap-1 px-0 min-[360px]:gap-1.5 [&_svg]:size-3.5 min-[360px]:[&_svg]:size-4",
              unidades > 0 && "bg-accion/15 hover:bg-accion/25",
            )}
          >
            {unidades > 0 ? (
              `${unidades} en el carrito`
            ) : (
              <>
                Elegir {p.eleccion} <ChevronDown aria-hidden strokeWidth={3} />
              </>
            )}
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
              sinStock ? (
                // El texto no se toca: deja pasar el toque al link de la tarjeta. El ícono, sí.
                <div className="mt-3 flex">
                  <p className={cn(BASE, COLORES.sinStock, AGOTADO, linkStock && "rounded-r-none")}>
                    Fuera de stock
                  </p>
                  {linkStock && (
                    <a
                      ref={ref}
                      href={linkStock}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Consultar por WhatsApp"
                      aria-label={`Consultar por WhatsApp por ${p.marca} ${nombre}`}
                      className="relative flex w-9 shrink-0 items-center justify-center rounded-r-lg bg-accion/15 text-accion-fuerte outline-none after:absolute after:inset-y-0 after:-right-2.5 after:-left-1 hover:bg-accion/25 focus-visible:ring-3 focus-visible:ring-accion sm:w-11 [&_svg]:size-5"
                    >
                      <IconoWhatsApp />
                    </a>
                  )}
                </div>
              ) : (
                <BotonAgregar
                  ref={ref}
                  producto={completo}
                  sinStock={false}
                  agregado={false}
                  onAgregar={agregar}
                  className={cn(BOTON, LETRA)}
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
