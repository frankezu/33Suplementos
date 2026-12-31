import type { ConfigTienda } from "@/lib/config";

/** En la respuesta: `**negrita**`, `[frase](whatsapp)` y `[frase](lugar)`, que son links. */
export type Pregunta = { pregunta: string; respuesta: string };

export type Momento = {
  cuando: string;
  /** El texto va siempre en dos líneas, una por cada parte: como mucho, unas 26 letras. */
  pasos: { titulo: string; texto: [string, string] }[];
};

/** "Cómo comprar", separado por el día en que se hace cada paso. */
export const PASOS: Momento[] = [
  {
    cuando: "Hoy",
    pasos: [
      {
        titulo: "Elegí tus productos",
        texto: ["¿Tenés dudas?", "Te damos una mano."],
      },
      {
        titulo: "Confirmá el pedido",
        texto: ["Con tus datos y un código", "que te llega por mail."],
      },
      {
        titulo: "Transferí",
        texto: ["Cuando quieras, o en", "el momento de la entrega."],
      },
    ],
  },
  {
    cuando: "Mañana",
    pasos: [
      {
        titulo: "Retirá tu compra",
        texto: ["Coordiná con nosotros", "por WhatsApp."],
      },
    ],
  },
];

/** La frase abajo del título de la lista de productos. */
export const BAJADA_PRODUCTOS = "Retirás mañana en [Allen](lugar).";

/** Las respuestas usan los datos de `config`, así no quedan viejas cuando cambian. */
export function preguntasFrecuentes(
  config: Pick<ConfigTienda, "descuentoTransferencia" | "lugarRetiro" | "direccionRetiro">,
): Pregunta[] {
  const pct = config.descuentoTransferencia;
  const lugar =
    [config.lugarRetiro, config.direccionRetiro].filter(Boolean).join(", ") || "el gimnasio";

  return [
    {
      pregunta: "¿Cómo puedo pagar?",
      respuesta:
        "Por **transferencia bancaria**, al confirmar el pedido o **en el momento de la entrega**." +
        (pct > 0 ? ` Tenés **${pct} % de descuento**, que ya ves aplicado en el carrito.` : "") +
        " También aceptamos efectivo al retirar. Más adelante vas a poder pagar con débito y crédito por Mercado Pago.",
    },
    {
      pregunta: "¿Dónde retiro mi compra?",
      respuesta: `Retirás en [${lugar}](lugar).`,
    },
    {
      pregunta: "¿Cuándo puedo retirar?",
      respuesta:
        "**Comprás hoy y retirás mañana.** Si hacés el pedido temprano, puede estar **el mismo día**. [Coordiná con nosotros por WhatsApp](whatsapp) el día y la hora.",
    },
    {
      pregunta: "¿Hacen envíos?",
      respuesta: "Por ahora no, **lo pasás a buscar**. Más adelante vamos a sumar **envío gratis**.",
    },
    {
      pregunta: "¿Tengo que crear una cuenta?",
      respuesta:
        "**No hay contraseñas ni registro.** Para comprar o ver tus pedidos te enviamos un código por mail. Mientras tengas la sesión iniciada, no te lo volvemos a pedir.",
    },
    {
      pregunta: "¿Cómo veo mi pedido?",
      respuesta:
        "Tocá el **ícono de cuenta**, arriba a la derecha, y entrá con **el mail que usaste al comprar**.",
    },
    {
      pregunta: "Cerré la página y no anoté los datos para transferir. ¿Qué hago?",
      respuesta:
        "Están en **Mi cuenta**: tocá el ícono de arriba a la derecha y entrá con el mail que usaste al comprar. **No hace falta que hagas el pedido de nuevo.**",
    },
  ];
}
