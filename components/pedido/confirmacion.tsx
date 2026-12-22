import { formatearPesos } from "@/lib/formato";

type ConfirmacionProps = {
  pedidoId: number;
  total: number;
  alias: string;
  cvu: string;
  titular: string;
  direccionRetiro: string;
  lugarRetiro: string;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkComprobante: string | null;
};

/** Lista de datos, sin los vacíos. */
function Datos({ filas }: { filas: [etiqueta: string, valor: string][] }) {
  return (
    <dl className="flex flex-col gap-2">
      {filas
        .filter(([, valor]) => valor)
        .map(([etiqueta, valor]) => (
          <div key={etiqueta}>
            <dt className="text-sm text-texto-suave">{etiqueta}</dt>
            <dd className="font-medium break-words select-all">{valor}</dd>
          </div>
        ))}
    </dl>
  );
}

export function Confirmacion(p: ConfirmacionProps) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <p className="text-texto-suave">¡Gracias! Recibimos tu compra.</p>
        <h1 className="font-titulo text-3xl font-bold">Pedido #{p.pedidoId}</h1>
      </div>

      <section className="flex flex-col gap-3 bg-panel p-4 shadow-base">
        <h2 className="font-titulo text-xl font-bold">
          Para pagar, transferí {formatearPesos(p.total)} a esta cuenta
        </h2>
        <Datos
          filas={[
            ["Alias", p.alias],
            ["CVU", p.cvu],
            ["Titular", p.titular],
          ]}
        />
      </section>

      {p.linkComprobante && (
        <section className="flex flex-col gap-2">
          <a
            href={p.linkComprobante}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center rounded-lg bg-whatsapp px-4 font-bold text-fondo"
          >
            Enviar comprobante por WhatsApp
          </a>
          {/* Un link de WhatsApp no puede adjuntar archivos: lo hace el cliente. */}
          <p className="text-sm text-texto-suave">
            Se abre el chat con el mensaje escrito. Adjuntá ahí la foto o el PDF del comprobante.
          </p>
        </section>
      )}

      <section className="flex flex-col gap-3 bg-panel/40 p-4">
        <h2 className="font-titulo text-xl font-bold">Retiro en el gimnasio</h2>
        <Datos
          filas={[
            ["Lugar", p.lugarRetiro],
            ["Dirección", p.direccionRetiro],
          ]}
        />
        <p>Coordiná con nosotros por WhatsApp el día y la hora.</p>
      </section>
    </div>
  );
}
