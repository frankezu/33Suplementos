const numero = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** 63000 → "$63.000" */
export function formatearPesos(monto: number): string {
  return `$${numero.format(monto)}`;
}

const fecha = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Argentina/Buenos_Aires",
});

/** "2026-12-26T02:30:00Z" → "25 dic, 23:30". Se usa en el servidor: el navegador puede escribirla distinto. */
export function formatearFecha(iso: string): string {
  const partes = Object.fromEntries(
    fecha.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]),
  );
  // Según la versión, el mes viene con punto o con "de" adelante: se arma a mano.
  return `${partes.day} ${partes.month.replace(".", "")}, ${partes.hour}:${partes.minute}`;
}
