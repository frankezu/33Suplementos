import type { ReactNode } from "react";
import { BotonCopiar } from "@/components/pedido/boton-copiar";
import { formatearPesos } from "@/lib/formato";

type DatoProps = {
  etiqueta: string;
  valor: string;
  /** El que más importa: en letra grande. */
  grande?: boolean;
  /** Letra más chica en el celular, para que un número largo entre en un renglón. */
  largo?: boolean;
  children?: ReactNode;
};

/** Un dato con su etiqueta. Vacío, no se muestra. */
export function Dato({ etiqueta, valor, grande = false, largo = false, children }: DatoProps) {
  if (!valor) return null;
  const letra = grande
    ? "font-titulo text-5xl leading-tight font-bold tracking-tight"
    : `font-bold ${largo ? "text-sm leading-7 sm:text-lg" : "text-lg"}`;
  return (
    <div className="flex items-center justify-between gap-2 sm:gap-3">
      <div className="min-w-0">
        <dt className="text-sm">{etiqueta}</dt>
        <dd className={`wrap-anywhere select-all ${letra}`}>{valor}</dd>
      </div>
      {children}
    </div>
  );
}

type DatosTransferenciaProps = {
  /** Sin él, no hay renglón de monto: en "Mi cuenta" el total está justo arriba. */
  total?: number;
  alias: string;
  cvu: string;
  titular: string;
  copiarComoLink?: boolean;
};

/** A dónde transferir. Lo que la tienda no tiene cargado, no se muestra. */
export function DatosTransferencia(p: DatosTransferenciaProps) {
  return (
    <dl className="flex flex-col gap-4">
      {p.total !== undefined && <Dato etiqueta="Monto" valor={formatearPesos(p.total)} grande />}
      <Dato etiqueta="Alias" valor={p.alias}>
        <BotonCopiar nombre="alias" valor={p.alias} comoLink={p.copiarComoLink} />
      </Dato>
      <Dato etiqueta="CVU" valor={p.cvu} largo>
        <BotonCopiar nombre="CVU" valor={p.cvu} comoLink={p.copiarComoLink} />
      </Dato>
      <Dato etiqueta="Titular" valor={p.titular} />
    </dl>
  );
}
