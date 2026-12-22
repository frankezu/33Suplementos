import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/marca/wordmark";

export type LinkCategoria = { nombre: string; href: string };

type HeaderProps = {
  cantidadCarrito: number;
  categorias: LinkCategoria[];
};

export function Header({ cantidadCarrito, categorias }: HeaderProps) {
  const productos = cantidadCarrito === 1 ? "1 producto" : `${cantidadCarrito} productos`;
  return (
    <header className="sticky top-0 z-10 border-b bg-fondo">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 px-4 pt-2 sm:pb-2">
        <Link href="/" className="flex h-11 items-center">
          <Wordmark className="text-xl" />
        </Link>
        {categorias.length > 0 && (
          // En el celular las categorías van en un segundo renglón.
          <nav
            aria-label="Categorías"
            className="order-last flex w-full gap-6 overflow-x-auto sm:order-none sm:w-auto sm:flex-1"
          >
            {categorias.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="flex h-11 shrink-0 items-center text-sm text-texto-suave hover:text-texto"
              >
                {c.nombre}
              </Link>
            ))}
          </nav>
        )}
        <Link
          href="/carrito"
          aria-label={`Carrito, ${productos}`}
          className="relative flex size-11 items-center justify-center"
        >
          <ShoppingCart aria-hidden className="size-6" />
          {cantidadCarrito > 0 && (
            <span className="absolute top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-accion px-1 text-xs font-bold">
              {cantidadCarrito}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
}
