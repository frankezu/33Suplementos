import { formatearPesos } from "@/lib/formato";

type ResumenCompraProps = {
  subtotal: number;
  descuentoPct: number;
  descuento: number;
  total: number;
};

export function ResumenCompra({ subtotal, descuentoPct, descuento, total }: ResumenCompraProps) {
  return (
    <section aria-label="Resumen" className="flex flex-col gap-2">
      {descuento > 0 && (
        <>
          <p className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatearPesos(subtotal)}</span>
          </p>
          <p className="flex justify-between gap-3 text-texto-suave">
            <span>Pagás por transferencia: {descuentoPct}% de descuento</span>
            <span>-{formatearPesos(descuento)}</span>
          </p>
        </>
      )}
      <p className="flex items-baseline justify-between font-titulo text-3xl font-bold tracking-tight">
        <span>Total</span>
        <span>{formatearPesos(total)}</span>
      </p>
      <p className="text-sm text-texto-suave">Retiro en el gimnasio</p>
    </section>
  );
}
