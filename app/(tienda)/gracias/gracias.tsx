"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Confirmacion } from "@/components/pedido/confirmacion";
import { descargar } from "@/lib/descargar";
import { comprobantePdf } from "@/lib/pedidos/comprobante";
import { leerUltimoPedido, textoUltimoPedido } from "@/lib/pedidos/ultimo";
import { linkWhatsApp, textoEntrega } from "@/lib/whatsapp";

const sinCambios = () => () => {};

/** Muestra el último pedido de esta pestaña. Si no hay, vuelve al inicio. */
export function Gracias() {
  const router = useRouter();
  // undefined: todavía no se leyó el navegador (render del servidor).
  const texto = useSyncExternalStore(sinCambios, textoUltimoPedido, () => undefined);
  const pedido = texto === undefined ? null : leerUltimoPedido(texto);
  const sinPedido = texto !== undefined && !pedido;

  useEffect(() => {
    if (sinPedido) router.replace("/");
  }, [sinPedido, router]);

  if (!pedido) return null;
  return (
    <Confirmacion
      pedidoId={pedido.pedidoId}
      lineas={pedido.lineas}
      descuento={pedido.descuento}
      total={pedido.total}
      alias={pedido.alias}
      cvu={pedido.cvu}
      titular={pedido.titular}
      direccionRetiro={pedido.direccionRetiro}
      lugarRetiro={pedido.lugarRetiro}
      linkEntrega={linkWhatsApp(
        pedido.whatsappTienda,
        textoEntrega(pedido.pedidoId, pedido.total),
      )}
      onDescargar={() =>
        descargar(
          comprobantePdf(pedido),
          "application/pdf",
          `33-suplementos-pedido-${pedido.pedidoId}.pdf`,
        )
      }
    />
  );
}
