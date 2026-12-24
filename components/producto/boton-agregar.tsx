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
  onAgregar: () => void;
  /** Color de lo que tiene detrás. */
  sobre?: "claro" | "oscuro";
  /** Por defecto, "Agregar". */
  texto?: string;
  ref?: Ref<HTMLButtonElement>;
  className?: string;
};

const BASE =
  "flex h-12 items-center justify-center gap-2 rounded-lg px-5 font-bold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-offset-2 [&_svg]:size-5";

const COLORES = {
  claro: {
    boton: "bg-accion text-texto hover:bg-accion-fuerte focus-visible:ring-accion",
    link: "border-2 border-accion text-accion-fuerte hover:bg-nicho focus-visible:ring-accion",
    sinStock: "bg-nicho text-panel",
  },
  oscuro: {
    boton: "bg-texto text-fondo shadow-boton hover:bg-nicho focus-visible:ring-texto-suave",
    link: "border-2 border-texto text-texto hover:bg-estante focus-visible:ring-texto-suave",
    sinStock: "bg-estante text-texto-suave",
  },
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

  const texto = p.texto ?? "Agregar";
  const colores = COLORES[p.sobre ?? "claro"];
  if (p.sinStock) {
    return (
      <button disabled className={cn(BASE, colores.sinStock, p.className)}>
        Sin stock
      </button>
    );
  }
  if (p.agregado) {
    return (
      <Link
        ref={recibirFoco}
        href="/carrito"
        className={cn(BASE, colores.link, p.className)}
      >
        Ver en el carrito
      </Link>
    );
  }
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        pulsado.current = true;
        p.onAgregar();
      }}
      aria-label={`${texto} ${p.producto} al carrito`}
      className={cn(BASE, colores.boton, p.className)}
    >
      <ShoppingCart aria-hidden /> {texto}
    </button>
  );
}
