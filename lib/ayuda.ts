import type { ConfigTienda } from "@/lib/config";

export type Pregunta = { pregunta: string; respuesta: string };

export const PASOS = [
  {
    titulo: "Elegí tus productos",
    texto: "Sumalos al carrito y fijate las cantidades.",
  },
  {
    titulo: "Confirmá el pedido",
    texto: "Completá tu nombre, mail, WhatsApp y DNI. No hace falta crear una cuenta.",
  },
  {
    titulo: "Transferí",
    texto: "Mandanos el comprobante por WhatsApp o transferí en el momento de la entrega.",
  },
  {
    titulo: "Retirá tu compra",
    texto: "Coordiná con nosotros por WhatsApp y pasá a buscarla.",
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
