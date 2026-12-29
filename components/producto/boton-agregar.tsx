import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRef, type Ref } from "react";
import { cn } from "@/lib/utils";

type BotonAgregarProps = {
  /** Nombre completo, para lectores de pantalla. */
  producto: string;
  sinStock: boolean;
  /** Ya está en el carrito. */
  agregado: boolean;
  onAgregar: (evento: React.MouseEvent) => void;
  ref?: Ref<HTMLButtonElement>;
  className?: string;
};

/** También las usa el botón que abre las opciones en la tarjeta. */
export const BASE =
  "flex h-12 items-center justify-center gap-2 rounded-lg px-5 font-bold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-offset-2 [&_svg]:size-5 [&_svg]:shrink-0";

export const COLORES = {
  boton: "repisa-boton frente letra-boton bg-accion text-tiza hover:bg-accion-fuerte focus-visible:ring-accion",
  link: "contorno-boton letra-boton [--contorno:var(--accion)] text-accion-fuerte hover:bg-nicho focus-visible:ring-accion",
  sinStock: "letra-menu bg-nicho font-normal text-texto/65",
};

export function BotonAgregar({ ref, ...p }: BotonAgregarProps) {
  // Al agregar, el link reemplaza al botón y recibe el foco: si no, con teclado se vuelve al
  // principio de la página.
  const pulsado = useRef(false);
  function recibirFoco(link: HTMLAnchorElement | null) {
    if (!link || !pulsado.current) return;
    pulsado.current = false;
    link.focus({ preventScroll: true });
  }

  if (p.sinStock) {
    // Ocupa el lugar del botón, pero es un texto: no hay nada para tocar.
    return <p className={cn(BASE, COLORES.sinStock, p.className)}>Fuera de stock</p>;
  }
  if (p.agregado) {
    return (
      <Link
        ref={recibirFoco}
        href="/carrito"
        className={cn(BASE, COLORES.link, p.className)}
      >
        Ver en el carrito
      </Link>
    );
  }
  return (
    <button
      ref={ref}
      type="button"
      onClick={(e) => {
        pulsado.current = true;
        p.onAgregar(e);
      }}
      aria-label={`Agregar ${p.producto} al carrito`}
      className={cn(BASE, COLORES.boton, p.className)}
    >
      <ShoppingCart aria-hidden /> Agregar
    </button>
  );
}
