// Sin servidor ni Zod a propósito: esto también lo usa el navegador.

export const ESTADOS = ["pendiente de pago", "pagado", "retirado", "cancelado"] as const;
export type EstadoPedido = (typeof ESTADOS)[number];

export type Paso = {
  hasta: EstadoPedido;
  texto: string;
  tipo: "principal" | "secundario";
  /** Si está, se pregunta antes. */
  pregunta?: { texto: (pedidoId: number) => string; confirmar: string };
};

const CANCELAR: Paso = {
  hasta: "cancelado",
  texto: "Cancelar pedido",
  tipo: "secundario",
  pregunta: { texto: (id) => `¿Cancelar el pedido #${id}?`, confirmar: "Sí, cancelar" },
};
const VOLVER_A_PENDIENTE: Paso = {
  hasta: "pendiente de pago",
  texto: "Volver a pendiente",
  tipo: "secundario",
};

export const PASOS_PEDIDO: Record<EstadoPedido, Paso[]> = {
  "pendiente de pago": [
    {
      hasta: "pagado",
      texto: "Marcar pagado",
      tipo: "principal",
      // El mail que recibe el cliente no se puede deshacer.
      pregunta: {
        texto: () => "¿Ya viste la transferencia en el banco? Le avisamos al cliente por mail.",
        confirmar: "Sí, ya la vi",
      },
    },
    { hasta: "retirado", texto: "Pagó y retiró", tipo: "secundario" },
    CANCELAR,
  ],
  pagado: [
    { hasta: "retirado", texto: "Marcar retirado", tipo: "principal" },
    VOLVER_A_PENDIENTE,
    CANCELAR,
  ],
  retirado: [{ hasta: "pagado", texto: "Volver a pagado", tipo: "secundario" }],
  cancelado: [VOLVER_A_PENDIENTE],
};

export type PedidoAdmin = {
  id: number;
  /** Ya escrita para mostrar. */
  fecha: string;
  nombre: string;
  whatsapp: string;
  dni: string;
  subtotal: number;
  descuento: number;
  total: number;
  estado: EstadoPedido;
  notas: string;
  stockDescontado: boolean;
  items: {
    varianteId: number;
    titulo: string;
    cantidad: number;
    subtotal: number;
    descontado: number;
  }[];
};

/** En la lista no viaja el DNI: se ve solo en el detalle. */
export type PedidoDeLista = Omit<PedidoAdmin, "dni">;

export type Faltante = { titulo: string; faltan: number };

/** Lo que no alcanzó el stock al cobrar el pedido. */
export function faltantes(p: Pick<PedidoAdmin, "stockDescontado" | "items">): Faltante[] {
  if (!p.stockDescontado) return [];
  return p.items
    .filter((item) => item.descontado < item.cantidad)
    .map((item) => ({ titulo: item.titulo, faltan: item.cantidad - item.descontado }));
}

const enumerar = new Intl.ListFormat("es-AR");

export function avisoFaltantes(lista: Faltante[]): string | null {
  if (lista.length === 0) return null;
  const verbo = lista.length === 1 && lista[0].faltan === 1 ? "faltó" : "faltaron";
  const detalle = enumerar.format(lista.map(({ titulo, faltan }) => `${faltan} de ${titulo}`));
  return `No alcanzaba el stock: ${verbo} ${detalle}. Revisá cuántos quedan.`;
}

/** Cómo salió el mail al cliente. Null: ese cambio no manda ninguno. */
export type MailAlCliente = "enviado" | "falló" | null;

/** Lo que devuelve un cambio de estado. */
export type Cambio = { faltantes: Faltante[]; mail: MailAlCliente };

export function avisoDeCambio(
  pedidoId: number,
  estado: EstadoPedido,
  mail: MailAlCliente,
): string {
  const cambio = `Pedido #${pedidoId}: ${estado}.`;
  if (mail === "enviado") return `${cambio} Le avisamos al cliente por mail.`;
  if (mail === "falló") {
    return `${cambio} No se pudo mandar el mail: avisale al cliente por WhatsApp.`;
  }
  return cambio;
}

/** Un número de la dirección (`/pedidos/12`, `?antes=12`). Si no es un entero positivo, nada. */
export function leerNumero(texto: unknown): number | undefined {
  if (typeof texto !== "string" || !/^[1-9]\d*$/.test(texto)) return undefined;
  const numero = Number(texto);
  return Number.isSafeInteger(numero) ? numero : undefined;
}
