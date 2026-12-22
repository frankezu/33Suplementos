import { ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Precio } from "@/components/producto/precio";
import { Button, buttonVariants } from "@/components/ui/button";
import { titulo, type Variante } from "@/lib/catalogo/variante";
import { cn } from "@/lib/utils";

type TarjetaVarianteProps = {
  variante: Variante;
  /** Null si no está en oferta. */
  porcentajeOferta: number | null;
  onAgregar: () => void;
  /** Ya está en el carrito. */
  agregado: boolean;
};

const unir = (...partes: (string | null)[]) => partes.filter(Boolean).join(" · ");

export function TarjetaVariante({
  variante: v,
  porcentajeOferta,
  onAgregar,
  agregado,
}: TarjetaVarianteProps) {
  return (
    <article className="flex h-full flex-col bg-panel/40 shadow-base">
      <div className="relative aspect-square bg-panel">
        {v.imagen ? (
          <Image
            src={v.imagen}
            alt={titulo(v)}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="flex h-full items-center justify-center p-4 text-center font-titulo font-bold text-texto-suave"
          >
            {v.nombre}
          </div>
        )}
        {porcentajeOferta !== null && (
          <p className="absolute top-2 left-2 bg-oferta px-2 py-1 leading-none font-titulo font-bold">
            <span aria-hidden>-{porcentajeOferta} %</span>
            <span className="sr-only">{porcentajeOferta} % de descuento</span>
          </p>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="text-xs text-texto-suave">{unir(v.marca, v.submarca)}</p>
        <h3 className="font-titulo font-bold leading-tight">{v.nombre}</h3>
        <p className="text-sm text-texto-suave">{unir(v.sabor, v.tamano)}</p>

        <div className="mt-auto flex flex-col gap-2 pt-2">
          <Precio precio={v.precio} precioOferta={v.precioOferta} />
          {v.stock === 0 ? (
            <Button disabled className="h-11 w-full">
              Sin stock
            </Button>
          ) : agregado ? (
            <Link
              href="/carrito"
              className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full")}
            >
              Ver en el carrito
            </Link>
          ) : (
            <Button
              onClick={onAgregar}
              aria-label={`Agregar ${titulo(v)} al carrito`}
              className="h-11 w-full bg-accion text-texto"
            >
              <ShoppingCart aria-hidden /> Agregar
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
