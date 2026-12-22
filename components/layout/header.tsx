"use client";

import { Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Wordmark } from "@/components/marca/wordmark";

export type LinkCategoria = { nombre: string; href: string };

type HeaderProps = {
  cantidadCarrito: number;
  categorias: LinkCategoria[];
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

export function Header({ cantidadCarrito, categorias }: HeaderProps) {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const productos = cantidadCarrito === 1 ? "1 producto" : `${cantidadCarrito} productos`;
  const links = [{ nombre: "Productos", href: "/productos" }, ...categorias];

  return (
    <header
      // Con el menú abierto se oscurece, para separarse de la portada azul.
      className={`sticky top-0 z-30 md:bg-panel ${abierto ? "bg-fondo" : "bg-panel"}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") cerrar();
      }}
    >
      {/* Celular: menú, nombre y carrito. Desde md: nombre, links y carrito. */}
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 md:h-20">
        <button
          type="button"
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={abierto}
          aria-controls="menu"
          onClick={() => setAbierto(!abierto)}
          className={`-ml-2.5 flex size-11 items-center justify-center md:hidden ${FOCO}`}
        >
          {abierto ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>

        <Link href="/" onClick={cerrar} className={`flex h-11 items-center md:w-fit ${FOCO}`}>
          <Wordmark className="text-xl md:text-2xl" />
        </Link>

        <nav aria-label="Principal" className="hidden gap-8 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex h-11 items-center font-medium underline-offset-8 hover:underline ${FOCO}`}
            >
              {l.nombre}
            </Link>
          ))}
        </nav>

        <Link
          href="/carrito"
          onClick={cerrar}
          aria-label={`Carrito, ${productos}`}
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
          className="fixed inset-x-0 top-16 bottom-0 bg-fondo/80 md:hidden"
        />
      )}
      {abierto && (
        <nav
          id="menu"
          aria-label="Principal"
          className="absolute inset-x-0 top-full flex flex-col border-b bg-fondo px-4 pb-6 md:hidden"
        >
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={cerrar}
              className={`flex h-14 items-center font-titulo text-2xl font-bold ${FOCO}`}
            >
              {l.nombre}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
