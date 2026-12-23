import Image from "next/image";
import Link from "next/link";
import type { TipoEnvase } from "@/lib/catalogo/envase";
import { BotonAgregar } from "./boton-agregar";
import { Descuento } from "./descuento";
import { Envase } from "./envase";
import { EtiquetaPrecio } from "./etiqueta-precio";

type TarjetaOfertaProps = {
  marca: string;
  nombre: string;
  /** Página del producto. */
  href: string;
  /** Sabor y tamaño. */
  detalle: string;
  /** Con el fondo quitado: va directo sobre el azul. */
  foto: string | null;
  /** Envase en blanco, para cuando no hay foto sin fondo. */
  envase: { tipo: TipoEnvase; src: string };
  precio: number;
  precioOferta: number | null;
  /** Null si es menor al 1 %. */
  porcentaje: number | null;
  agregado: boolean;
  onAgregar: () => void;
};

/** Un producto parado en la repisa, con su precio en el frente. */
export function TarjetaOferta(p: TarjetaOfertaProps) {
  return (
    <article className="flex h-full flex-col">
      <div className="grid flex-1 grid-cols-[clamp(7rem,35vw,8.5rem)_minmax(0,1fr)] items-end gap-5 sm:grid-cols-[12.5rem_1fr] sm:gap-7">
        <div className="relative h-56 sm:h-80">
          {p.foto ? (
            <Image
              src={p.foto}
              alt=""
              fill
              sizes="(min-width: 640px) 200px, 136px"
              className="object-contain object-bottom drop-shadow-lg"
            />
          ) : (
            <Envase
              {...p.envase}
              nombre={p.nombre}
              className="mx-auto h-full max-w-full drop-shadow-lg"
            />
          )}
          {p.porcentaje !== null && (
            <Descuento
              porcentaje={p.porcentaje}
              className="absolute top-3 -right-3 px-2.5 py-2 text-lg sm:text-xl"
            />
          )}
        </div>
        <div className="pb-6">
          <p className="text-sm text-texto-suave sm:text-base">{p.marca}</p>
          <h3 className="font-titulo text-[clamp(1.2rem,6vw,1.5rem)] leading-tight font-bold tracking-tight sm:text-3xl">
            <Link
              href={p.href}
              className="rounded-lg underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-texto-suave"
            >
              {p.nombre}
            </Link>
          </h3>
          <BotonAgregar
            sobre="oscuro"
            producto={`${p.marca} ${p.nombre} ${p.detalle}`}
            sinStock={false}
            agregado={p.agregado}
            onAgregar={p.onAgregar}
            className="mt-4 w-fit px-4 sm:px-5"
          />
        </div>
      </div>
      {/* La repisa sigue de lado a lado por detrás de toda la fila. */}
      <div className="relative py-3 pt-[calc(0.75rem+7px)] before:absolute before:-inset-x-[100vw] before:inset-y-0 before:-z-10 before:border-t-[7px] before:border-repisa-canto before:bg-repisa before:shadow-repisa">
        <EtiquetaPrecio texto={p.detalle} precio={p.precio} precioOferta={p.precioOferta} />
      </div>
    </article>
  );
}
