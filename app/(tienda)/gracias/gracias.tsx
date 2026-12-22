"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Confirmacion } from "@/components/pedido/confirmacion";
import { leerUltimoPedido, textoUltimoPedido } from "@/lib/pedidos/ultimo";
import { linkWhatsApp, textoComprobante } from "@/lib/whatsapp";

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
      total={pedido.total}
      alias={pedido.alias}
      cvu={pedido.cvu}
      titular={pedido.titular}
      direccionRetiro={pedido.direccionRetiro}
      horarioRetiro={pedido.horarioRetiro}
      linkComprobante={linkWhatsApp(
        pedido.whatsappTienda,
        textoComprobante(pedido.pedidoId, pedido.total),
      )}
    />
  );
}
