import { Download } from "lucide-react";
import Link from "next/link";
import { CLASES_WHATSAPP_LARGO } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";
import { Dato, DatosTransferencia } from "@/components/pedido/datos-transferencia";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import { formatearPesos } from "@/lib/formato";

type ConfirmacionProps = {
  pedidoId: number;
  lineas: { id: number; titulo: string; cantidad: number; subtotal: number }[];
  descuento: number;
  total: number;
  alias: string;
  cvu: string;
  titular: string;
  direccionRetiro: string;
  lugarRetiro: string;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkEntrega: string | null;
  /** Descarga el comprobante del pedido. El de compra es otro: va cuando se confirma el pago. */
  onDescargar: () => void;
};

const TITULO = "font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca";
const BLOQUE = "flex flex-col gap-5 px-5 py-6 shadow-panel sm:px-8 sm:py-8";

type CompraProps = Pick<ConfirmacionProps, "lineas" | "descuento" | "total" | "onDescargar">;

function Compra({ lineas, descuento, total, onDescargar }: CompraProps) {
  return (
    <section className={`${BLOQUE} placa`}>
      <h2 className={TITULO}>Tu compra</h2>
      <ul className="flex flex-col gap-2">
        {lineas.map((linea) => (
          <li key={linea.id} className="flex justify-between gap-4">
            <span className="min-w-0 break-words">
              {linea.cantidad} × {linea.titulo}
            </span>
            <span className="shrink-0">{formatearPesos(linea.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1 border-t border-texto-suave/30 pt-4">
        {descuento > 0 && (
          <p className="flex justify-between gap-4 text-texto-suave">
            <span>Descuento por transferencia</span>
            <span className="shrink-0">-{formatearPesos(descuento)}</span>
          </p>
        )}
        <p className="flex justify-between gap-4 font-titulo text-2xl font-bold tracking-tight">
          <span>Total</span>
          <span>{formatearPesos(total)}</span>
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onDescargar}
          className="contorno-boton letra-boton flex min-h-12 items-center justify-center gap-2 rounded-lg px-3 py-2 text-[0.8125rem] leading-tight outline-none hover:bg-estante focus-visible:ring-3 focus-visible:ring-texto-suave sm:text-[0.9375rem]"
        >
          <Download aria-hidden className="size-5 shrink-0" />
          Descargar comprobante del pedido
        </button>
        <p className="text-sm text-texto-suave">Es el detalle del pedido, no confirma el pago.</p>
        <p className="mt-2">
          Podés ver cómo va tu pedido en{" "}
          <Link
            href="/cuenta"
            className="rounded-sm whitespace-nowrap underline underline-offset-4 outline-offset-2 outline-current hover:decoration-2 focus-visible:outline-2"
          >
            Mi cuenta
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

/** Primero lo que hay que hacer (transferir) y al lado lo que ya se sabe. */
export function Confirmacion(p: ConfirmacionProps) {
  return (
    <Pagina
      titulo={{ fuerte: "Pedido", fino: `#${p.pedidoId}` }}
      bajada="¡Gracias! Recibimos tu compra."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <section className={`${BLOQUE} papel`}>
          <h2 className={TITULO}>Datos para transferir</h2>
          <div className="flex flex-col gap-1">
            <p>Podés transferir ahora o en el momento de la entrega.</p>
            <p className="text-sm">También aceptamos efectivo al retirar.</p>
          </div>
          <div className="border-t-2 border-current pt-5">
            <DatosTransferencia
              total={p.total}
              alias={p.alias}
              cvu={p.cvu}
              titular={p.titular}
            />
          </div>
          {/* Un link de WhatsApp no puede adjuntar archivos: lo hace el cliente. */}
          <p className="mt-auto border-t-2 border-current pt-5">
            Cuando transfieras, mandanos por WhatsApp el comprobante de la transferencia.
          </p>
        </section>

        <div className="flex flex-col gap-6">
          <Compra
            lineas={p.lineas}
            descuento={p.descuento}
            total={p.total}
            onDescargar={p.onDescargar}
          />
          <section className={`${BLOQUE} flex-1 placa`}>
            <h2 className={TITULO}>Retiro en el gimnasio</h2>
            <dl className="flex flex-col gap-3">
              <Dato etiqueta="Lugar" valor={p.lugarRetiro} />
              <Dato etiqueta="Dirección" valor={p.direccionRetiro} />
            </dl>
            <p>Coordiná con nosotros por WhatsApp el día y la hora.</p>
            {p.linkEntrega && (
              <a
                href={p.linkEntrega}
                target="_blank"
                rel="noopener noreferrer"
                className={`${CLASES_WHATSAPP_LARGO} sm:w-full`}
              >
                <IconoWhatsApp />
                Coordinar entrega por WhatsApp
              </a>
            )}
          </section>
        </div>
      </div>
    </Pagina>
  );
}
