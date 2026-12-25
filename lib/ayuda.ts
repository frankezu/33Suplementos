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
        texto: ["Con tus datos de contacto,", "sin crear una cuenta."],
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

/** La frase abajo del título de la lista de productos. Se escribe como las respuestas. */
export function bajadaProductos(config: Pick<ConfigTienda, "descuentoTransferencia">): string {
  const pct = config.descuentoTransferencia;
  const descuento = pct > 0 ? ` con **${pct} % de descuento**` : "";
  return `Retirás mañana en [Allen](lugar). Pagás por transferencia${descuento}.`;
}

/** Las respuestas usan los datos de `config`, así no quedan viejas cuando cambian. */
export function preguntasFrecuentes(
  config: Pick<ConfigTienda, "descuentoTransferencia" | "lugarRetiro" | "direccionRetiro">,
): Pregunta[] {
  const pct = config.descuentoTransferencia;
  const lugar = [config.lugarRetiro, config.direccionRetiro].filter(Boolean).join(", ");
  const enLugar = lugar ? `en ${lugar}` : "en el gimnasio";

  return [
    {
      pregunta: "¿Cómo puedo pagar?",
      respuesta:
        "Por **transferencia bancaria**, al confirmar el pedido o **en el momento de la entrega**. No aceptamos efectivo." +
        (pct > 0 ? ` Tenés **${pct} % de descuento**, que ya ves aplicado en el carrito.` : "") +
        " Más adelante vas a poder pagar con débito y crédito por Mercado Pago.",
    },
    {
      pregunta: "¿Dónde retiro mi compra?",
      respuesta: `Retirás [${enLugar}](lugar).`,
    },
    {
      pregunta: "¿Cuándo puedo retirar?",
      respuesta:
        "**Al día siguiente, seguro.** Si comprás temprano, a veces también **el mismo día**. [Coordiná con nosotros por WhatsApp](whatsapp) el día y la hora.",
    },
    {
      pregunta: "¿Hacen envíos?",
      respuesta: "Por ahora no, **lo pasás a buscar**. Más adelante vamos a sumar **envío gratis**.",
    },
    {
      pregunta: "Cerré la página y no anoté los datos para transferir. ¿Qué hago?",
      respuesta:
        "[Escribinos por WhatsApp](whatsapp) con tu nombre y, si lo tenés, el número de pedido. **No hace falta que hagas el pedido de nuevo.**",
    },
  ];
}
