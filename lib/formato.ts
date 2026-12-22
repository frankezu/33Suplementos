const numero = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** 63000 → "$63.000" */
export function formatearPesos(monto: number): string {
  return `$${numero.format(monto)}`;
}
