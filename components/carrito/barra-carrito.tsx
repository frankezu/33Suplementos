import Link from "next/link";
import { textoCantidad } from "@/lib/carrito";

type BarraCarritoProps = {
  cantidad: number;
};

/**
 * Acceso al carrito siempre a mano en el celular. A la derecha deja lugar para el botón de
 * WhatsApp y la insignia de Netlify.
 */
export function BarraCarrito({ cantidad }: BarraCarritoProps) {
  return (
    <>
      <p role="status" className="sr-only">
        {textoCantidad(cantidad)} en el carrito
      </p>
      {cantidad > 0 && (
        <div className="placa sticky bottom-4 mr-20 flex select-none items-center justify-between gap-2 p-2 pl-3 shadow-base lg:hidden">
          <p className="text-[clamp(0.875rem,4.4vw,1rem)] leading-tight font-bold">
            {textoCantidad(cantidad)}
          </p>
          <Link
            href="/carrito"
            className="repisa-boton letra-boton flex h-11 items-center rounded-lg bg-texto px-3 text-[0.8125rem] whitespace-nowrap text-fondo outline-none hover:bg-nicho focus-visible:ring-3 focus-visible:ring-texto-suave"
          >
            Ver carrito
          </Link>
        </div>
      )}
    </>
  );
}
