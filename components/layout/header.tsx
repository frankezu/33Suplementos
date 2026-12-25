"use client";

import { Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { textoCantidad } from "@/lib/carrito";
import { cn } from "@/lib/utils";
import { LinkInicio } from "./link-inicio";

export type LinkCategoria = { nombre: string; ancla: string };

type HeaderProps = {
  cantidadCarrito: number;
  categorias: LinkCategoria[];
  /** Porcentaje por transferencia. Con 0, la franja no aparece. */
  descuento: number;
  /** En la lista completa: las categorías son partes de la misma página. */
  enProductos: boolean;
  /** Ancla de la categoría que se está mirando en la lista. */
  activa: string | null;
  /** En el carrito y en gracias: solo el nombre y el carrito, para no distraer. */
  simple: boolean;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

const LINKS = [
  { texto: "Guía de suplementos", href: "/guia/creatina" },
  { texto: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
  { texto: "Sobre nosotros", href: "/sobre-nosotros" },
];

function LinkCarrito({ cantidad }: { cantidad: number }) {
  return (
    <Link
      href="/carrito"
      aria-label={`Carrito, ${textoCantidad(cantidad)}`}
      className={`relative flex size-11 shrink-0 items-center justify-center ${FOCO}`}
    >
      <ShoppingCart aria-hidden />
      {cantidad > 0 && (
        <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-texto px-1 text-xs font-bold text-fondo">
          {cantidad}
        </span>
      )}
    </Link>
  );
}

/**
 * Descuento, nombre con carrito y categorías, todo fijo: si algo se fuera al bajar, el resto
 * pegaría un salto. Con el teléfono acostado taparía mucho y quedan solo las categorías.
 * En el celular, los links de ayuda van en un menú: no entran al lado del nombre.
 */
export function Header(p: HeaderProps) {
  const { cantidadCarrito, descuento, simple } = p;
  const conFranja = descuento > 0 && !simple;
  const [abierto, setAbierto] = useState(false);
  const botonMenu = useRef<HTMLButtonElement>(null);

  return (
    <header
      // Cualquier link del encabezado cierra el menú, también los de categorías.
      onClick={(e) => {
        if ((e.target as Element).closest("a")) setAbierto(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !abierto) return;
        setAbierto(false);
        botonMenu.current?.focus();
      }}
      className={cn(
        "bg-panel",
        !simple && "sticky top-0 z-30",
        !simple &&
          (conFranja
            ? "[@media(max-height:30rem)]:-top-22"
            : "[@media(max-height:30rem)]:-top-14"),
      )}
    >
      {conFranja && (
        <p className="flex min-h-8 items-center justify-center bg-fondo px-4 text-center text-[0.8125rem] text-texto-suave sm:text-sm">
          <span>
            <strong className="text-texto">{descuento} % de descuento</strong> pagando por
            transferencia
          </span>
        </p>
      )}
      <div className="mx-auto flex h-14 max-w-6xl items-center px-4 lg:h-17">
        <LinkInicio
          className={`mr-auto flex h-11 items-center ${FOCO}`}
          classNameNombre="text-[1.75rem] lg:text-4xl"
        />
        {!simple && (
          <nav aria-label="Ayuda" className="mr-3 hidden gap-6 lg:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`flex h-11 items-center text-texto-suave hover:text-texto ${FOCO}`}
              >
                {l.texto}
              </Link>
            ))}
          </nav>
        )}
        <div className="-mr-2.5 flex">
          <LinkCarrito cantidad={cantidadCarrito} />
          {!simple && (
            <button
              ref={botonMenu}
              type="button"
              aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={abierto}
              aria-controls="menu"
              onClick={() => setAbierto(!abierto)}
              className={`flex size-11 items-center justify-center lg:hidden ${FOCO}`}
            >
              {abierto ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
          )}
        </div>
      </div>
      {!simple && <Categorias {...p} />}
      {!simple && abierto && (
        <>
          {/* Oscurece la página y la fila del nombre; tocar afuera cierra. */}
          <div
            aria-hidden
            onClick={() => setAbierto(false)}
            className="fixed inset-0 -z-10 bg-fondo/80 lg:hidden"
          />
          <nav
            id="menu"
            aria-label="Ayuda"
            className="absolute inset-x-0 top-full bg-fondo px-4 py-2 shadow-base lg:hidden"
          >
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={`flex h-12 items-center text-lg ${FOCO}`}>
                {l.texto}
              </Link>
            ))}
          </nav>
        </>
      )}
    </header>
  );
}

function Categorias({ categorias, enProductos, activa }: HeaderProps) {
  const lista = useRef<HTMLUListElement>(null);

  // Si la fila no entra en la pantalla, se corre de costado hasta mostrar la marcada.
  useEffect(() => {
    const ul = lista.current!;
    const li = ul.querySelector("[aria-current]")?.parentElement;
    if (li) ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2 });
  }, [enProductos, activa]);

  const estilo = (marcada: boolean) =>
    cn(
      "flex h-11 items-center border-y-3 border-transparent font-medium whitespace-nowrap outline-none",
      "focus-visible:ring-3 focus-visible:ring-texto-suave focus-visible:ring-inset",
      // Sin negrita: cambia el ancho y corre a las de al lado.
      marcada ? "border-b-repisa-canto text-texto" : "text-texto-suave hover:text-texto",
    );
  const enTodos = enProductos && activa === null;

  return (
    <nav aria-label="Productos" className="bg-estante">
      <div className="mx-auto max-w-6xl px-4">
        <ul
          ref={lista}
          className="relative flex gap-4 overflow-x-auto text-sm [scrollbar-width:none] sm:gap-7 sm:text-base"
        >
          <li>
            <Link
              href="/productos"
              // En la misma página, Next no sube hasta arriba.
              onClick={() => {
                if (enProductos) window.scrollTo(0, 0);
              }}
              aria-current={enTodos ? "page" : undefined}
              className={estilo(enTodos)}
            >
              {categorias.length > 0 ? "Todos" : "Productos"}
            </Link>
          </li>
          {categorias.map(({ nombre, ancla }) => {
            const marcada = enProductos && activa === ancla;
            const props = {
              "aria-current": marcada ? ("location" as const) : undefined,
              className: estilo(marcada),
            };
            return (
              <li key={ancla}>
                {/* En la lista, link común: con el de Next, a veces se perdía el #categoría. */}
                {enProductos ? (
                  <a href={`#${ancla}`} {...props}>
                    {nombre}
                  </a>
                ) : (
                  <Link href={`/productos#${ancla}`} {...props}>
                    {nombre}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
