"use client";

import { Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { textoCantidad } from "@/lib/carrito";
import { LinkInicio } from "./link-inicio";

export type LinkCategoria = { nombre: string; href: string };

type HeaderProps = {
  cantidadCarrito: number;
  categorias: LinkCategoria[];
  /** En la lista completa: "Productos" queda marcado. */
  enProductos: boolean;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

export function Header({ cantidadCarrito, categorias, enProductos }: HeaderProps) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const actual = enProductos ? "page" : undefined;

  return (
    <header
      // Con el menú abierto se oscurece, para separarse de la portada azul.
      className={`sticky top-0 z-30 lg:bg-panel ${abierto ? "bg-fondo" : "bg-panel"}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") cerrar();
      }}
    >
      {/* Celular: menú, nombre y carrito. Desde lg: nombre, links y carrito. */}
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 lg:h-20">
        <button
          type="button"
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={abierto}
          aria-controls="menu"
          onClick={() => setAbierto(!abierto)}
          className={`-ml-2.5 flex size-11 items-center justify-center lg:hidden ${FOCO}`}
        >
          {abierto ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>

        <LinkInicio
          onClick={cerrar}
          className={`flex h-11 items-center lg:w-fit ${FOCO}`}
          classNameNombre="text-[clamp(1.45rem,7.2vw,1.8rem)] whitespace-nowrap lg:text-4xl"
        />

        {/* "Productos" es la lista completa; las categorías son partes de ella y van más suaves. */}
        <nav aria-label="Principal" className="hidden items-center lg:flex">
          <Link
            href="/productos"
            aria-current={actual}
            className={`flex h-11 items-center text-lg font-bold underline-offset-8 hover:underline aria-[current=page]:underline ${FOCO}`}
          >
            Productos
          </Link>
          {categorias.length > 0 && (
            <div className="ml-6 flex gap-6 border-l pl-6">
              {categorias.map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  className={`flex h-11 items-center text-texto-suave hover:text-texto ${FOCO}`}
                >
                  {c.nombre}
                </Link>
              ))}
            </div>
          )}
        </nav>

        <Link
          href="/carrito"
          onClick={cerrar}
          aria-label={`Carrito, ${textoCantidad(cantidadCarrito)}`}
          className={`relative -mr-2.5 flex size-11 items-center justify-center justify-self-end ${FOCO}`}
        >
          <ShoppingCart aria-hidden />
          {cantidadCarrito > 0 && (
            <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-texto px-1 text-xs font-bold text-fondo">
              {cantidadCarrito}
            </span>
          )}
        </Link>
      </div>

      {abierto && (
        <div
          aria-hidden
          onClick={cerrar}
          className="fixed inset-x-0 top-16 bottom-0 bg-fondo/80 lg:hidden"
        />
      )}
      {abierto && (
        <nav
          id="menu"
          aria-label="Principal"
          className="absolute inset-x-0 top-full flex flex-col border-b bg-fondo px-4 pb-6 lg:hidden"
        >
          <Link
            href="/productos"
            onClick={cerrar}
            aria-current={actual}
            className={`flex h-14 items-center font-titulo text-2xl font-bold underline-offset-8 aria-[current=page]:underline ${FOCO}`}
          >
            Productos
          </Link>
          {categorias.length > 0 && (
            <div className="flex flex-col border-l pl-4">
              {categorias.map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  onClick={cerrar}
                  className={`flex h-12 items-center text-lg text-texto-suave ${FOCO}`}
                >
                  {c.nombre}
                </Link>
              ))}
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
