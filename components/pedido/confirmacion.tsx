import type { ReactNode } from "react";
import { BotonCopiar } from "@/components/pedido/boton-copiar";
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
};

type DatoProps = {
  etiqueta: string;
  valor: string;
  /** Letra más chica en el celular, para que un número largo entre en un renglón. */
  largo?: boolean;
  children?: ReactNode;
};

/** Un dato con su etiqueta. Vacío, no se muestra. */
function Dato({ etiqueta, valor, largo = false, children }: DatoProps) {
  if (!valor) return null;
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <dt className="text-sm text-texto-suave">{etiqueta}</dt>
        <dd
          className={`font-medium break-words select-all ${largo ? "text-sm leading-6 sm:text-base" : ""}`}
        >
          {valor}
        </dd>
      </div>
      {children}
    </div>
  );
}

function Compra({ lineas, descuento, total }: Pick<ConfirmacionProps, "lineas" | "descuento" | "total">) {
  return (
    <section className="flex flex-col gap-3 bg-panel/40 p-4">
      <h2 className="font-titulo text-xl font-bold">Tu compra</h2>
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
      <div className="flex flex-col gap-1 border-t pt-3">
        {descuento > 0 && (
          <p className="flex justify-between gap-4 text-texto-suave">
            <span>Descuento por transferencia</span>
            <span className="shrink-0">-{formatearPesos(descuento)}</span>
          </p>
        )}
        <p className="flex justify-between gap-4 font-titulo text-xl font-bold">
          <span>Total</span>
          <span>{formatearPesos(total)}</span>
        </p>
      </div>
    </section>
  );
}

export function Confirmacion(p: ConfirmacionProps) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <p className="text-texto-suave">¡Gracias! Recibimos tu compra.</p>
        <h1 className="font-titulo text-3xl font-bold">Pedido #{p.pedidoId}</h1>
      </div>

      <Compra lineas={p.lineas} descuento={p.descuento} total={p.total} />

      <section className="flex flex-col gap-3 bg-panel p-4 shadow-base">
        <h2 className="font-titulo text-xl font-bold">Datos para transferir</h2>
        <p>Podés transferir ahora o en el momento de la entrega.</p>
        <dl className="flex flex-col gap-3">
          <Dato etiqueta="Monto" valor={formatearPesos(p.total)} />
          <Dato etiqueta="Alias" valor={p.alias}>
            <BotonCopiar nombre="alias" valor={p.alias} />
          </Dato>
          <Dato etiqueta="CVU" valor={p.cvu} largo>
            <BotonCopiar nombre="CVU" valor={p.cvu} />
          </Dato>
          <Dato etiqueta="Titular" valor={p.titular} />
        </dl>
        {/* Un link de WhatsApp no puede adjuntar archivos: lo hace el cliente. */}
        <p className="text-sm text-texto-suave">
          Cuando transfieras, mandanos el comprobante por WhatsApp.
        </p>
      </section>

      <section className="flex flex-col gap-3 bg-panel/40 p-4">
        <h2 className="font-titulo text-xl font-bold">Retiro en el gimnasio</h2>
        <dl className="flex flex-col gap-2">
          <Dato etiqueta="Lugar" valor={p.lugarRetiro} />
          <Dato etiqueta="Dirección" valor={p.direccionRetiro} />
        </dl>
        <p>Coordiná con nosotros por WhatsApp el día y la hora.</p>
        {p.linkEntrega && (
          <a
            href={p.linkEntrega}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-whatsapp px-4 py-2 text-center font-bold text-fondo"
          >
            <IconoWhatsApp className="size-5 shrink-0" />
            Coordinar entrega por WhatsApp
          </a>
        )}
      </section>
    </div>
  );
}
