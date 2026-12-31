"use client";

import { CircleUserRound, Menu, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/marca/wordmark";
import { textoCantidad } from "@/lib/carrito";
import { cn } from "@/lib/utils";
import { FOCO } from "./foco";
import { LinkInicio } from "./link-inicio";

export type LinkCategoria = { nombre: string; ancla: string };

type HeaderProps = {
  cantidadCarrito: number;
  cuentaIniciada: boolean;
  categorias: LinkCategoria[];
  /** En la lista completa: las categorías son partes de la misma página. */
  enProductos: boolean;
  /** Ancla de la categoría que se está mirando en la lista. */
  activa: string | null;
  /** En el carrito y en gracias: solo el nombre, la cuenta y el carrito, para no distraer. */
  simple: boolean;
};

const LINKS = [
  { texto: "Guía de suplementos", href: "/guia/creatina" },
  { texto: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
  { texto: "Sobre nosotros", href: "/sobre-nosotros" },
];

/** Lleno con la cuenta iniciada. Ocupa siempre lo mismo: iniciarla no corre nada. */
function LinkCuenta({ iniciada }: { iniciada: boolean }) {
  return (
    <Link
      href="/cuenta"
      aria-label={iniciada ? "Mi cuenta" : "Ingresar"}
      className={`flex size-11 shrink-0 items-center justify-center ${FOCO}`}
    >
      {iniciada ? (
        <svg aria-hidden viewBox="0 0 24 24" className="size-6">
          <circle cx="12" cy="12" r="11" className="fill-texto" />
          <circle cx="12" cy="10" r="3.75" className="fill-panel" />
          <path d="M5.2 18.6a7.4 7.4 0 0 1 13.6 0A9.5 9.5 0 0 1 12 21.5a9.5 9.5 0 0 1-6.8-2.9Z" className="fill-panel" />
        </svg>
      ) : (
        <CircleUserRound aria-hidden />
      )}
    </Link>
  );
}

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
 * Nombre con cuenta, carrito y categorías, todo fijo: si algo se fuera al bajar, el resto
 * pegaría un salto. Con el teléfono acostado taparía mucho y quedan solo las categorías.
 * En el celular, los links de ayuda van en un menú: no entran al lado del nombre.
 */
export function Header(p: HeaderProps) {
  const { cantidadCarrito, simple } = p;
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
        !simple && "sticky top-0 z-30 [@media(max-height:30rem)]:-top-14",
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center px-4 lg:h-17">
        <LinkInicio
          className={`mr-auto flex h-11 items-center ${FOCO}`}
        >
          <Wordmark
            className="gap-2.5 max-[23rem]:gap-2 lg:gap-3.5"
            cubo="h-10 max-[23rem]:h-8 lg:h-12"
            // Crece con la pantalla: en la más angosta, más grande empujaría los íconos.
            palabra="h-[min(1.6875rem,13.8vw-1.8375rem)] max-[23rem]:h-[min(1.35rem,13.8vw-1.71875rem)] lg:h-[2.3125rem]"
          />
        </LinkInicio>
        {!simple && (
          <nav aria-label="Ayuda" className="mr-3 hidden gap-6 lg:flex">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`letra-menu flex h-11 items-center text-sm text-texto-suave hover:text-texto ${FOCO}`}
              >
                {l.texto}
              </Link>
            ))}
          </nav>
        )}
        <div className="-mr-2.5 flex">
          <LinkCuenta iniciada={p.cuentaIniciada} />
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
              <Link key={l.href} href={l.href} className={`letra-menu flex h-12 items-center ${FOCO}`}>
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
      "flex h-11 items-center border-y-3 border-transparent whitespace-nowrap outline-none",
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
          className="letra-menu relative flex gap-4 overflow-x-auto text-[clamp(0.6875rem,3.3vw,0.8125rem)] [scrollbar-width:none] sm:gap-7 sm:text-sm"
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
