import type { ConfigTienda } from "@/lib/config";

export type Pregunta = { pregunta: string; respuesta: string };

export type Momento = { cuando: string; pasos: { titulo: string; texto: string }[] };

/** "Cómo comprar", separado por el día en que se hace cada paso. */
export const PASOS: Momento[] = [
  {
    cuando: "Hoy",
    pasos: [
      {
        titulo: "Elegí tus productos",
        texto: "O consultanos y te orientamos.",
      },
      {
        titulo: "Confirmá el pedido",
        texto: "Con tus datos de contacto, sin necesidad de crear una cuenta.",
      },
      {
        titulo: "Transferí",
        texto: "Cuando quieras, o en el momento de la entrega.",
      },
    ],
  },
  {
    cuando: "Mañana",
    pasos: [
      {
        titulo: "Retirá tu compra",
        texto: "Coordiná con nosotros por WhatsApp.",
      },
    ],
  },
];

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
        "Por transferencia bancaria. No aceptamos efectivo." +
        (pct > 0 ? ` Tenés ${pct} % de descuento, que ya ves aplicado en el carrito.` : ""),
    },
    {
      pregunta: "¿Dónde retiro mi compra?",
      respuesta: `Retirás ${enLugar}.`,
    },
    {
      pregunta: "¿Cuándo puedo retirar?",
      respuesta:
        "Coordiná con nosotros por WhatsApp el día y la hora. Podés transferir antes o en el momento de la entrega.",
    },
    {
      pregunta: "¿Hacen envíos?",
      respuesta: "Por ahora no, lo pasás a buscar.",
    },
    {
      pregunta: "Cerré la página y no anoté los datos para transferir. ¿Qué hago?",
      respuesta:
        "Escribinos por WhatsApp con tu nombre y, si lo tenés, el número de pedido. No hace falta que compres de nuevo.",
    },
  ];
}
