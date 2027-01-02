"use client";

import { ArrowLeft, ChevronUp, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { AgregarOContar } from "@/components/carrito/agregar-o-contar";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import {
  descuentoDe,
  elegidaAlAbrir,
  esSinFondo,
  nombreConSubmarca,
  opcionDelLink,
  opcionInicial,
  textoElegir,
  textoStock,
  type Producto,
} from "@/lib/catalogo/productos";
import { textoScoops } from "@/lib/catalogo/scoops";
import { formatearPesos } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { BASE, BotonAgregar, COLORES } from "./boton-agregar";
import { Descuento } from "./descuento";
import { Envase } from "./envase";
import { FotoConLupa } from "./foto-con-lupa";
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
  /** Unidades en el carrito, por id de variante. */
  cantidades: Record<number, number>;
  onAgregar: (id: number) => void;
  onCambiar: (id: number, cantidad: number) => void;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

const sinAvisos = () => () => {};

/** La opción con la que llega quien viene de Google. La página ya está armada: se lee al abrirla. */
function useOpcionDelLink(): number | null {
  return useSyncExternalStore(
    sinAvisos,
    () => opcionDelLink(window.location.search),
    () => null,
  );
}

const LETRA_BOTON = "h-full w-full text-[1.0625rem]";

/**
 * Página de un producto. Las fotos, el precio y el botón son los de la opción elegida. Si hay varias
 * con stock, ninguna viene marcada, salvo que el link la pida: se elige antes de agregar.
 */
export function FichaProducto(props: FichaProductoProps) {
  const { producto: p, volver, beneficio, guia, retiro, linkConsulta, cantidades } = props;
  const [tocadaId, setTocadaId] = useState<number | null>(null);
  const delLink = useOpcionDelLink();
  const elegidaId = tocadaId ?? delLink;
  const [pidiendo, setPidiendo] = useState(false);
  const opciones = useRef<HTMLFieldSetElement>(null);
  const elegida = p.opciones.find((o) => o.id === elegidaId) ?? elegidaAlAbrir(p);
  const mostrada = elegida ?? opcionInicial(p);
  // Sin elegir, el precio es el más bajo de varios, como en la tarjeta de la lista.
  const desde = !elegida && p.variaPrecio;
  const descuento = desde
    ? descuentoDe(p)
    : mostrada.porcentajeOferta
      ? { porcentaje: mostrada.porcentajeOferta }
      : null;
  const cantidad = elegida ? (cantidades[elegida.id] ?? 0) : 0;
  const marca = [p.marca, p.submarca].filter(Boolean).join(" ");
  const conOpciones = p.opciones.length > 1;
  const nombre = `${marca} ${p.nombre}`;
  const completo = [nombre, conOpciones ? elegida?.etiqueta : p.comun].filter(Boolean).join(" ");
  const foto = mostrada.fotos[0] ?? null;
  const fotoConFondo = foto !== null && !esSinFondo(foto);
  const lugar = retiro.lugar || retiro.direccion;

  // Lleva a las opciones y las resalta: en la computadora ya están a la vista y nada se movería.
  function pedirEleccion() {
    setPidiendo(true);
    opciones.current?.querySelector<HTMLInputElement>("input:enabled")?.focus({ preventScroll: true });
    opciones.current?.scrollIntoView({ block: "nearest" });
  }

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
        {mostrada.fotos.length > 1 ? (
          <Galeria fotos={mostrada.fotos} opcionId={mostrada.id} nombre={nombre} />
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
                <FotoConLupa src={foto} alt={nombre} arriba />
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
            <fieldset ref={opciones} className="flex scroll-my-32 flex-wrap gap-2.5">
              <legend className="mb-3 font-bold">{textoElegir(p.eleccion)}</legend>
              {p.opciones.map((o) => (
                <label
                  key={o.id}
                  className={cn(
                    "contorno-boton letra-boton flex min-h-12 cursor-pointer items-center rounded-lg px-3.5 text-[0.8125rem] leading-tight has-checked:border-accion has-checked:border-t-repisa-canto has-checked:bg-accion has-checked:text-tiza has-focus-visible:ring-3 has-focus-visible:ring-texto-suave has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:text-texto-suave hover:not-has-disabled:[--contorno:var(--texto)] sm:px-4 sm:text-[0.9375rem]",
                    pidiendo && !elegida && "not-has-disabled:[--contorno:var(--texto)]",
                  )}
                >
                  <input
                    type="radio"
                    name="opcion"
                    value={o.id}
                    checked={o.id === elegida?.id}
                    disabled={o.stock === 0}
                    onChange={() => setTocadaId(o.id)}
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
              {(descuento || (mostrada.precioOferta !== null && !desde)) && (
                <span className="mb-3 flex items-center gap-3 text-xl">
                  {/* Con varios precios, el tachado sería el de una sola opción y confunde. */}
                  {mostrada.precioOferta !== null && !desde && (
                    <>
                      <span className="sr-only">Precio normal:</span>
                      <s className="text-texto-suave">{formatearPesos(mostrada.precio)}</s>
                    </>
                  )}
                  {descuento && <Descuento {...descuento} className="text-base leading-none" />}
                  {!desde && <span className="sr-only">Precio de oferta:</span>}
                </span>
              )}
              {desde && <span className="font-texto text-xl text-texto-suave">Desde </span>}
              <b className="text-5xl tracking-tight">
                {formatearPesos(mostrada.precioOferta ?? mostrada.precio)}
              </b>
            </p>
            {mostrada.scoops && (
              <p aria-live="polite" className="mt-3 text-lg text-texto-suave">
                {textoScoops(mostrada.scoops)}
              </p>
            )}
            {/* Agotado, ya lo dice lo que va en el lugar del botón. Sin elegir, el renglón queda vacío:
                así, al elegir, no se corre lo de abajo. */}
            {mostrada.stock > 0 && (
              <p aria-live="polite" className="mt-4 min-h-[1lh] font-bold">
                {elegida && textoStock(elegida.stock)}
              </p>
            )}
            {beneficio && <p className="mt-1">{beneficio}</p>}
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            {/* La misma caja para el botón y el contador: al tocar, nada se corre bajo el dedo. */}
            <div className="flex h-14 w-full shrink-0 items-center justify-between sm:w-60 lg:w-56 xl:w-60">
              {!elegida ? (
                <button
                  type="button"
                  onClick={pedirEleccion}
                  className={cn(BASE, COLORES.link, LETRA_BOTON)}
                >
                  Elegir {p.eleccion} <ChevronUp aria-hidden strokeWidth={3} />
                </button>
              ) : elegida.stock === 0 ? (
                <p className={cn(BASE, COLORES.sinStock, LETRA_BOTON)}>Fuera de stock</p>
              ) : (
                <AgregarOContar
                  producto={completo}
                  cantidad={cantidad}
                  puedeSumar={cantidad < elegida.stock}
                  onAgregar={() => props.onAgregar(elegida.id)}
                  onCambiar={(nueva) => props.onCambiar(elegida.id, nueva)}
                  // Acá abajo no hay barra: al agregar, la página no se mueve.
                  className="scroll-mb-0 lg:scroll-mb-0 xl:scroll-mb-0"
                >
                  {(ref, agregar) => (
                    <BotonAgregar
                      ref={ref}
                      producto={completo}
                      sinStock={false}
                      agregado={false}
                      onAgregar={agregar}
                      className={cn(LETRA_BOTON, "shadow-boton")}
                    />
                  )}
                </AgregarOContar>
              )}
              {cantidad > 0 && mostrada.stock > 0 && (
                <Link
                  href="/carrito"
                  className={`inline-flex h-11 items-center underline underline-offset-4 ${FOCO}`}
                >
                  Ver carrito
                </Link>
              )}
            </div>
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

          {lugar && mostrada.stock > 0 && (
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
