const numero = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });

/** 63000 → "$63.000" */
export function formatearPesos(monto: number): string {
  return `$${numero.format(monto)}`;
}

/** "12345678" → "12.345.678" */
export function formatearDni(dni: string): string {
  return dni.replace(/\B(?=(\d{3})+$)/g, ".");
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

const dia = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "short",
  timeZone: "America/Argentina/Buenos_Aires",
});

const DIA_MS = 24 * 60 * 60 * 1000;

/** "hoy, 11:20", "ayer, 23:30" o, si es de antes, como `formatearFecha`. Los días son los de Argentina. */
export function formatearFechaCercana(iso: string, ahora: Date): string {
  const completa = formatearFecha(iso);
  const hora = completa.split(", ")[1];
  const suDia = dia.format(new Date(iso));
  if (suDia === dia.format(ahora)) return `hoy, ${hora}`;
  // Argentina no cambia la hora: un día siempre dura 24.
  if (suDia === dia.format(ahora.getTime() - DIA_MS)) return `ayer, ${hora}`;
  return completa;
}
