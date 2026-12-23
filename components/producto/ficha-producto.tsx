"use client";

import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import { envaseConNombre, medida } from "@/lib/catalogo/envase";
import { esSinFondo, opcionInicial, textoStock, type Producto } from "@/lib/catalogo/productos";
import { formatearPesos } from "@/lib/formato";
import { BotonAgregar } from "./boton-agregar";
import { Descuento } from "./descuento";
import { Envase } from "./envase";
import { Foto } from "./foto";

type FichaProductoProps = {
  producto: Producto;
  /** A la categoría, en la lista de productos. */
  volver: { texto: string; href: string };
  /** Mensaje del descuento por transferencia. Null si no hay. */
  beneficio: string | null;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkConsulta: string | null;
  /** Ids de las variantes que ya están en el carrito. */
  enCarrito: number[];
  onAgregar: (id: number) => void;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

/** Página de un producto. La imagen, el precio y el botón son los de la opción elegida. */
export function FichaProducto(props: FichaProductoProps) {
  const { producto: p, volver, beneficio, linkConsulta, enCarrito, onAgregar } = props;
  const [elegidaId, setElegidaId] = useState(() => opcionInicial(p).id);
  const elegida = p.opciones.find((o) => o.id === elegidaId) ?? opcionInicial(p);
  const marca = [p.marca, p.submarca].filter(Boolean).join(" ");
  const conOpciones = p.opciones.length > 1;

  return (
    <article className="pt-6 pb-16 lg:pt-8 lg:pb-24">
      {/* Link común: con el de Next, a veces se perdía el #categoría y quedaba arriba de todo. */}
      <a
        href={volver.href}
        className={`inline-flex h-11 items-center gap-2 text-texto-suave hover:text-texto [&_svg]:size-5 ${FOCO}`}
      >
        <ArrowLeft aria-hidden /> {volver.texto}
      </a>

      <div className="mt-4 grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        {/* Parado en su propio pedazo de repisa. */}
        <div className="border-b-[14px] border-repisa placa px-6 pt-8 shadow-panel lg:pt-12">
          <div className="relative mx-auto h-72 max-w-sm sm:h-96 lg:h-[28rem]">
            {!elegida.imagen ? (
              <Envase
                {...envaseConNombre({ tamano: elegida.tamano, categoria: p.categoria }, p.id)}
                nombre={p.nombre}
                detalle={medida(elegida.tamano) ?? undefined}
                className="mx-auto h-full max-w-full drop-shadow-envase"
              />
            ) : esSinFondo(elegida.imagen) ? (
              <Image
                src={elegida.imagen}
                alt={`${marca} ${p.nombre}`}
                fill
                preload
                sizes="(min-width: 640px) 384px, 90vw"
                className="object-contain object-bottom drop-shadow-envase"
              />
            ) : (
              <div className="absolute inset-x-0 bottom-0 mx-auto aspect-square max-h-full bg-nicho">
                <Foto
                  src={elegida.imagen}
                  alt={`${marca} ${p.nombre}`}
                  sizes="(min-width: 640px) 384px, 90vw"
                  className="p-4"
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-start gap-7">
          <div>
            <p className="text-lg text-texto-suave">{marca}</p>
            <h1 className="mt-1 font-titulo text-[clamp(2.3rem,4.6vw,3.75rem)] leading-none font-bold tracking-tight text-balance">
              {p.nombre}
            </h1>
            {p.comun && <p className="mt-3 text-lg text-texto-suave">{p.comun}</p>}
          </div>

          {conOpciones && (
            <fieldset className="flex flex-wrap gap-2.5">
              <legend className="mb-3 font-bold">Elegí una opción</legend>
              {p.opciones.map((o) => (
                <label
                  key={o.id}
                  className="flex min-h-12 cursor-pointer items-center rounded-lg border border-texto-suave/50 px-4 font-medium has-checked:border-accion has-checked:bg-accion has-focus-visible:ring-3 has-focus-visible:ring-texto-suave has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:text-texto-suave hover:not-has-disabled:border-texto"
                >
                  <input
                    type="radio"
                    name="opcion"
                    value={o.id}
                    checked={o.id === elegida.id}
                    disabled={o.stock === 0}
                    onChange={() => setElegidaId(o.id)}
                    className="sr-only"
                  />
                  {o.etiqueta}
                  {o.stock === 0 && <span className="ml-1.5 font-normal">(sin stock)</span>}
                </label>
              ))}
            </fieldset>
          )}

          <div>
            <p aria-live="polite" className="font-titulo leading-none">
              {elegida.precioOferta !== null && (
                <span className="mb-3 flex items-center gap-3 text-xl">
                  <span className="sr-only">Precio normal:</span>
                  <s className="text-texto-suave">{formatearPesos(elegida.precio)}</s>
                  {elegida.porcentajeOferta !== null && (
                    <Descuento porcentaje={elegida.porcentajeOferta} className="text-base" />
                  )}
                  <span className="sr-only">Precio de oferta:</span>
                </span>
              )}
              <b className="text-5xl tracking-tight">
                {formatearPesos(elegida.precioOferta ?? elegida.precio)}
              </b>
            </p>
            <p aria-live="polite" className="mt-4 font-bold">
              {textoStock(elegida.stock)}
            </p>
            {beneficio && <p className="mt-1">{beneficio}</p>}
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <BotonAgregar
              sobre="oscuro"
              producto={[marca, p.nombre, conOpciones ? elegida.etiqueta : p.comun]
                .filter(Boolean)
                .join(" ")}
              sinStock={elegida.stock === 0}
              agregado={enCarrito.includes(elegida.id)}
              onAgregar={() => onAgregar(elegida.id)}
              className="h-14 px-10 text-lg"
            />
            {linkConsulta && (
              <a
                href={linkConsulta}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-11 items-center justify-center gap-2 underline underline-offset-4 [&_svg]:size-5 ${FOCO}`}
              >
                <IconoWhatsApp /> Consultar por WhatsApp
              </a>
            )}
          </div>

          {p.descripcion && (
            <p className="max-w-[60ch] border-t border-texto-suave/30 pt-6 text-pretty whitespace-pre-line">
              {p.descripcion}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
