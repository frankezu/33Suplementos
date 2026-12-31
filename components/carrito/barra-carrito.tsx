import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { textoCantidad } from "@/lib/carrito";

type BarraCarritoProps = {
  cantidad: number;
};

/**
 * Acceso al carrito siempre a mano: el ícono con la cantidad, abajo a la izquierda. Es angosto a
 * propósito: en el celular, a su derecha, Netlify muestra una insignia de casi 200 px. En la
 * computadora va en la esquina, a la misma altura y del mismo alto que el de WhatsApp.
 */
export function BarraCarrito({ cantidad }: BarraCarritoProps) {
  return (
    <>
      <p role="status" className="sr-only">
        {textoCantidad(cantidad)} en el carrito
      </p>
      {cantidad > 0 && (
        <Link
          href="/carrito"
          aria-label={`Ver carrito, ${textoCantidad(cantidad)}`}
          className="placa repisa-boton sticky bottom-4 flex h-11 items-center gap-2 self-start rounded-lg px-3 shadow-base outline-none select-none focus-visible:ring-3 focus-visible:ring-tinta focus-visible:ring-offset-2 focus-visible:ring-offset-tiza lg:fixed lg:bottom-20 lg:left-4 lg:z-20 lg:h-14 lg:px-4"
        >
          <ShoppingCart aria-hidden className="size-5 lg:size-6" />
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-texto px-1 text-xs font-bold text-fondo">
            {cantidad}
          </span>
        </Link>
      )}
    </>
  );
}
