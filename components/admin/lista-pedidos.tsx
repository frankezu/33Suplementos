"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Aviso, type TipoAviso } from "@/components/admin/aviso";
import { LINK_EN_AVISO } from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import type { CambiarEstado } from "@/components/admin/pasos-pedido";
import { TarjetaPedido } from "@/components/admin/tarjeta-pedido";
import { avisoDeCambio, avisoFaltantes, type PedidoDeLista } from "@/lib/admin/estados";

type ListaPedidosProps = {
  pedidos: PedidoDeLista[];
  /** Qué decir si no hay ninguno. */
  vacio: string;
  cambiar: CambiarEstado;
};

const LISTA_QUIETA_MS = 700;

/**
 * Al cambiar de estado, la tarjeta se va de la pestaña: el resultado se guarda acá, a la vista
 * aunque se haya bajado en la lista.
 */
export function ListaPedidos({ pedidos, vacio, cambiar }: ListaPedidosProps) {
  const [ultimo, setUltimo] = useState<{ id: number; texto: string; tipo: TipoAviso } | null>(null);

  // Un pedido que entra corre las tarjetas justo cuando se vuelve a la lista: el toque que iba a
  // uno caería sobre otro. Por un momento no se atiende ninguno.
  const ids = pedidos.map((pedido) => pedido.id).join();
  const vista = useRef({ ids, corrida: 0 });
  useLayoutEffect(() => {
    if (vista.current.ids !== ids) vista.current = { ids, corrida: Date.now() };
  }, [ids]);

  // Al irse una tarjeta o aparecer el aviso, las que quedan se deslizan hasta su lugar nuevo.
  const lista = useRef<HTMLDivElement>(null);
  const lugares = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const antes = lugares.current;
    lugares.current = new Map();
    for (const tarjeta of lista.current!.querySelectorAll<HTMLElement>("[data-pedido]")) {
      const id = tarjeta.dataset.pedido!;
      const lugar = tarjeta.offsetTop;
      lugares.current.set(id, lugar);
      const corrida = (antes.get(id) ?? lugar) - lugar;
      if (corrida === 0 || quieto) continue;
      tarjeta.animate([{ transform: `translateY(${corrida}px)` }, { transform: "none" }], {
        duration: 250,
        easing: "ease-out",
      });
    }
  }, [ids, ultimo]);

  function frenarSiSeCorrio(evento: React.MouseEvent) {
    if (Date.now() - vista.current.corrida >= LISTA_QUIETA_MS) return;
    evento.preventDefault();
    evento.stopPropagation();
  }

  return (
    <div ref={lista} onClickCapture={frenarSiSeCorrio} className="flex flex-col gap-4">
      {/* Está siempre en la página, para que el lector de pantalla anuncie el cambio. */}
      <div className={ultimo ? "sticky top-25 z-20 border border-tarjeta" : "sr-only"}>
        <Aviso tipo={ultimo?.tipo ?? "bien"}>
          {ultimo && (
            <>
              {ultimo.texto}
              <Link href={`/admin/pedidos/${ultimo.id}`} className={LINK_EN_AVISO}>
                Ver pedido
                <Espera />
              </Link>
            </>
          )}
        </Aviso>
      </div>
      {pedidos.length === 0 && <p className="text-texto-suave">{vacio}</p>}
      {pedidos.map((pedido) => (
        <div key={pedido.id} data-pedido={pedido.id}>
          <TarjetaPedido
            pedido={pedido}
            cambiar={cambiar}
            onCambio={(hasta, { faltantes, mail }) =>
              setUltimo({
                id: pedido.id,
                tipo: mail === "falló" || faltantes.length > 0 ? "ojo" : "bien",
                texto: [avisoDeCambio(pedido.id, hasta, mail), avisoFaltantes(faltantes)]
                  .filter(Boolean)
                  .join(" "),
              })
            }
          />
        </div>
      ))}
    </div>
  );
}
