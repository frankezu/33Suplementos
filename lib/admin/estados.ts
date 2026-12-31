// Sin servidor ni Zod a propósito: esto también lo usa el navegador.

export const ESTADOS = ["pendiente de pago", "pagado", "retirado", "cancelado"] as const;
export type EstadoPedido = (typeof ESTADOS)[number];

export type Paso = {
  hasta: EstadoPedido;
  texto: string;
  tipo: "principal" | "secundario" | "volver" | "cancelar";
  /** Si está, hace falta un segundo toque, en un botón que dice esto. */
  confirmar?: string;
};

const CANCELAR: Paso = {
  hasta: "cancelado",
  texto: "Cancelar pedido",
  tipo: "cancelar",
  confirmar: "Sí, cancelar",
};
const VOLVER_A_PENDIENTE: Paso = {
  hasta: "pendiente de pago",
  texto: "Volver a pendiente",
  tipo: "volver",
};

export const PASOS_PEDIDO: Record<EstadoPedido, Paso[]> = {
  "pendiente de pago": [
    {
      hasta: "pagado",
      texto: "Marcar pagado",
      tipo: "principal",
      // El mail que recibe el cliente no se puede deshacer.
      confirmar: "Confirmar pago",
    },
    { hasta: "retirado", texto: "Marcar pagado y retirado", tipo: "secundario" },
    CANCELAR,
  ],
  pagado: [
    { hasta: "retirado", texto: "Marcar retirado", tipo: "principal" },
    VOLVER_A_PENDIENTE,
    CANCELAR,
  ],
  retirado: [{ hasta: "pagado", texto: "Volver a pagado", tipo: "volver" }],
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
  /** Si está cancelado, lo hizo el cliente desde "Mi cuenta" y no la tienda. */
  canceladoPorCliente: boolean;
  items: {
    varianteId: number;
    titulo: string;
    /** El título en dos partes: "Platinum Whey Protein" y "Star Nutrition · Chocolate · 1 kg". */
    producto: string;
    detalle: string;
    cantidad: number;
    subtotal: number;
    descontado: number;
  }[];
};

/** En la lista no viaja el DNI: se ve solo en el detalle. */
export type PedidoDeLista = Omit<PedidoAdmin, "dni">;

/** El estado, como se lee en el panel: si está cancelado, dice quién lo canceló. */
export function textoEstado(
  pedido: Pick<PedidoDeLista, "estado" | "canceladoPorCliente">,
): string {
  if (pedido.estado !== "cancelado") return pedido.estado;
  return `cancelado por ${pedido.canceladoPorCliente ? "el cliente" : "la tienda"}`;
}

export type Faltante = { titulo: string; producto: string; faltan: number };

/** Lo que no alcanzó el stock al cobrar el pedido. */
export function faltantes(p: Pick<PedidoAdmin, "stockDescontado" | "items">): Faltante[] {
  if (!p.stockDescontado) return [];
  return p.items
    .filter((item) => item.descontado < item.cantidad)
    .map(({ titulo, producto, cantidad, descontado }) => ({
      titulo,
      producto,
      faltan: cantidad - descontado,
    }));
}

const enumerar = new Intl.ListFormat("es-AR");

/** "faltó 1 de Whey" o "faltaron 3 de Whey y 1 de Creatina". */
function queFalto(lista: Faltante[], nombre: "titulo" | "producto"): string {
  const verbo = lista.length === 1 && lista[0].faltan === 1 ? "faltó" : "faltaron";
  return `${verbo} ${enumerar.format(lista.map((f) => `${f.faltan} de ${f[nombre]}`))}`;
}

export function avisoFaltantes(lista: Faltante[]): string | null {
  if (lista.length === 0) return null;
  return `No alcanzaba el stock: ${queFalto(lista, "titulo")}. Revisá cuántos quedan.`;
}

/** Corto, para la tarjeta de la lista: el sabor y el tamaño ya están en el renglón de arriba. */
export function textoFaltantes(lista: Faltante[]): string | null {
  if (lista.length === 0) return null;
  const texto = queFalto(lista, "producto");
  return `${texto[0].toUpperCase()}${texto.slice(1)}.`;
}

/** Cómo salió el mail al cliente. Null: ese cambio no manda ninguno. */
export type MailAlCliente = "enviado" | "falló" | null;

/** Lo que devuelve un cambio de estado. */
export type Cambio = { faltantes: Faltante[]; mail: MailAlCliente };

/** `ojo`: salió, pero hay algo para mirar. */
export type AvisoDeCambio = { tipo: "bien" | "ojo"; texto: string };

export function avisoDeCambio(
  pedidoId: number,
  estado: EstadoPedido,
  { faltantes, mail }: Cambio,
): AvisoDeCambio {
  const partes = [
    `Pedido #${pedidoId}: ${estado}.`,
    mail === "enviado" && "Le avisamos al cliente por mail.",
    mail === "falló" && "No se pudo enviar el mail: avisale al cliente por WhatsApp.",
    avisoFaltantes(faltantes),
  ];
  return {
    tipo: mail === "falló" || faltantes.length > 0 ? "ojo" : "bien",
    texto: partes.filter(Boolean).join(" "),
  };
}

/** El error si el pedido ya no estaba como lo vio quien tocó el botón. */
export const YA_CAMBIO = "Este pedido ya cambió. Actualizá la página para ver cómo quedó.";

/** La pestaña de un estado. `antes`: el número del último pedido que ya se vio. */
export function direccionDeEstado(estado: EstadoPedido, antes?: number): string {
  const consulta = new URLSearchParams();
  if (estado !== "pendiente de pago") consulta.set("estado", estado);
  if (antes) consulta.set("antes", String(antes));
  return consulta.size ? `/admin?${consulta}` : "/admin";
}

/** `desde`: la pestaña a la que se vuelve, aunque el pedido cambie de estado. */
export function direccionDePedido(id: number, desde: EstadoPedido): string {
  return `/admin/pedidos/${id}?${new URLSearchParams({ desde })}`;
}

export function leerEstado(texto: unknown): EstadoPedido | undefined {
  return ESTADOS.find((estado) => estado === texto);
}

/** Un número de la dirección (`/pedidos/12`, `?antes=12`). Si no es un entero positivo, nada. */
export function leerNumero(texto: unknown): number | undefined {
  if (typeof texto !== "string" || !/^[1-9]\d*$/.test(texto)) return undefined;
  const numero = Number(texto);
  return Number.isSafeInteger(numero) ? numero : undefined;
}
