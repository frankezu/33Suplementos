"use client";

import { ArrowLeft, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import {
  esSinFondo,
  nombreConSubmarca,
  opcionInicial,
  textoStock,
  type Producto,
} from "@/lib/catalogo/productos";
import { textoScoops } from "@/lib/catalogo/scoops";
import { formatearPesos } from "@/lib/formato";
import { BotonAgregar } from "./boton-agregar";
import { Descuento } from "./descuento";
import { Envase } from "./envase";
import { Foto } from "./foto";
import { Galeria } from "./galeria";

type FichaProductoProps = {
  producto: Producto;
  /** A la categoría, en la lista de productos. */
  volver: { texto: string; href: string };
  /** Mensaje del descuento por transferencia. Null si no hay. */
  beneficio: string | null;
  /** Explica la categoría. Null si no hay guía. */
  guia: { texto: string; href: string } | null;
  /** Dónde se retira. Lo que no está cargado va vacío y no se muestra. */
  retiro: { lugar: string; direccion: string; linkMapa: string | null };
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkConsulta: string | null;
  /** Ids de las variantes que ya están en el carrito. */
  enCarrito: number[];
  onAgregar: (id: number) => void;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

/** Página de un producto. Las fotos, el precio y el botón son los de la opción elegida. */
export function FichaProducto(props: FichaProductoProps) {
  const { producto: p, volver, beneficio, guia, retiro, linkConsulta, enCarrito, onAgregar } = props;
  const [elegidaId, setElegidaId] = useState(() => opcionInicial(p).id);
  const elegida = p.opciones.find((o) => o.id === elegidaId) ?? opcionInicial(p);
  const marca = [p.marca, p.submarca].filter(Boolean).join(" ");
  const conOpciones = p.opciones.length > 1;
  const nombre = `${marca} ${p.nombre}`;
  const foto = elegida.fotos[0] ?? null;
  const fotoConFondo = foto !== null && !esSinFondo(foto);
  const lugar = retiro.lugar || retiro.direccion;

  return (
    <article className="pt-6 pb-16 lg:pt-8 lg:pb-24">
      {/* Link común: con el de Next, a veces se perdía el #categoría y quedaba arriba de todo. */}
      <a
        href={volver.href}
        className={`letra-menu inline-flex h-11 items-center gap-2 text-sm text-texto-suave hover:text-texto [&_svg]:size-5 ${FOCO}`}
      >
        <ArrowLeft aria-hidden /> {volver.texto}
      </a>

      <div className="mt-4 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-start lg:gap-16">
        {elegida.fotos.length > 1 ? (
          <Galeria fotos={elegida.fotos} opcionId={elegida.id} nombre={nombre} />
        ) : (
          // Parado en su propio pedazo de repisa. Una foto con fondo ocupa el recuadro entero.
          <div
            className={`border-b-[14px] border-repisa shadow-panel ${fotoConFondo ? "papel" : "placa px-6 pt-8 lg:pt-10"}`}
          >
            <div className={`relative ${fotoConFondo ? "aspect-square" : "h-80 sm:h-[30rem]"}`}>
              {!foto ? (
                <Envase
                  marca={p.marca}
                  nombre={nombreConSubmarca(p)}
                  arriba
                  className="mx-auto h-full max-w-full drop-shadow-envase"
                />
              ) : fotoConFondo ? (
                <Foto
                  src={foto}
                  alt={nombre}
                  sizes="(min-width: 1024px) 528px, 100vw"
                  arriba
                  className="p-3 lg:p-4"
                />
              ) : (
                <Image
                  src={foto}
                  alt={nombre}
                  fill
                  preload
                  sizes="(min-width: 1024px) 480px, 90vw"
                  className="object-contain object-bottom drop-shadow-envase"
                />
              )}
            </div>
          </div>
        )}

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
                  className="contorno-boton letra-boton flex min-h-12 cursor-pointer items-center rounded-lg px-3.5 text-[0.8125rem] leading-tight has-checked:border-accion has-checked:border-t-repisa-canto has-checked:bg-accion has-checked:text-tiza has-focus-visible:ring-3 has-focus-visible:ring-texto-suave has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:text-texto-suave hover:not-has-disabled:[--contorno:var(--texto)] sm:px-4 sm:text-[0.9375rem]"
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
                  {o.stock === 0 && <span className="ml-1.5 font-normal">(fuera de stock)</span>}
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
                    <Descuento
                      porcentaje={elegida.porcentajeOferta}
                      className="text-base leading-none"
                    />
                  )}
                  <span className="sr-only">Precio de oferta:</span>
                </span>
              )}
              <b className="text-5xl tracking-tight">
                {formatearPesos(elegida.precioOferta ?? elegida.precio)}
              </b>
            </p>
            {elegida.scoops && (
              <p aria-live="polite" className="mt-3 text-lg text-texto-suave">
                {textoScoops(elegida.scoops)}
              </p>
            )}
            {/* Agotado, ya lo dice lo que va en el lugar del botón. */}
            {elegida.stock > 0 && (
              <p aria-live="polite" className="mt-4 font-bold">
                {textoStock(elegida.stock)}
              </p>
            )}
            {beneficio && <p className="mt-1">{beneficio}</p>}
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <BotonAgregar
              producto={[marca, p.nombre, conOpciones ? elegida.etiqueta : p.comun]
                .filter(Boolean)
                .join(" ")}
              sinStock={elegida.stock === 0}
              agregado={enCarrito.includes(elegida.id)}
              onAgregar={() => onAgregar(elegida.id)}
              className="h-14 px-10 text-[1.0625rem] enabled:shadow-boton"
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

          {lugar && elegida.stock > 0 && (
            <div className="flex w-full gap-3 pt-2">
              <MapPin aria-hidden className="mt-0.5 size-6 shrink-0 text-texto-suave" />
              <div>
                <p className="text-lg leading-snug">
                  Retiro disponible en <b>{lugar}</b>
                </p>
                {retiro.lugar && retiro.direccion && (
                  <p className="mt-0.5 text-texto-suave">{retiro.direccion}</p>
                )}
                {retiro.linkMapa && (
                  <a
                    href={retiro.linkMapa}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex h-11 items-center underline underline-offset-4 ${FOCO}`}
                  >
                    Ver en Google Maps
                  </a>
                )}
              </div>
            </div>
          )}

          {(p.descripcion || guia) && (
            <div className="w-full">
              {p.descripcion && (
                <p className="max-w-[60ch] text-pretty whitespace-pre-line">{p.descripcion}</p>
              )}
              {guia && (
                <Link
                  href={guia.href}
                  className={`mt-2 inline-flex h-11 items-center underline underline-offset-4 ${FOCO}`}
                >
                  {guia.texto}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
