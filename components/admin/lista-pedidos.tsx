"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Aviso } from "@/components/admin/aviso";
import { LINK_EN_AVISO } from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import type { CambiarEstado } from "@/components/admin/pasos-pedido";
import { TarjetaPedido } from "@/components/admin/tarjeta-pedido";
import {
  avisoDeCambio,
  direccionDePedido,
  type AvisoDeCambio,
  type PedidoDeLista,
} from "@/lib/admin/estados";

type ListaPedidosProps = {
  pedidos: PedidoDeLista[];
  /** Qué decir si no hay ninguno. */
  vacio?: string;
  /** Muestra en qué estado está cada uno. */
  conEstado?: boolean;
  cambiar: CambiarEstado;
};

const LISTA_QUIETA_MS = 700;

/**
 * Al cambiar de estado, la tarjeta se va de la pestaña: el resultado se guarda acá, a la vista
 * aunque se haya bajado en la lista.
 */
export function ListaPedidos({ pedidos, vacio, conEstado, cambiar }: ListaPedidosProps) {
  const [ultimo, setUltimo] = useState<(AvisoDeCambio & { link: string }) | null>(null);

  // El botón que se tocó ya no está: el foco va al aviso, salvo que ya se haya llevado a otro lado.
  const aviso = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ultimo && document.activeElement === document.body) {
      aviso.current?.focus({ preventScroll: true });
    }
  }, [ultimo]);

  // Un pedido que entra o el aviso que aparece corren las tarjetas, y uno que cambió de estado tiene
  // otro botón en el mismo lugar: el toque caería donde no iba. Por un momento no se atiende ninguno.
  const enLista = pedidos.map(({ id, estado }) => `${id} ${estado}`).join();
  const vista = useRef({ enLista, ultimo, corrida: 0 });
  useLayoutEffect(() => {
    if (vista.current.enLista !== enLista || vista.current.ultimo !== ultimo) {
      vista.current = { enLista, ultimo, corrida: Date.now() };
    }
  }, [enLista, ultimo]);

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
  }, [enLista, ultimo]);

  function frenarSiSeCorrio(evento: React.MouseEvent) {
    if (Date.now() - vista.current.corrida >= LISTA_QUIETA_MS) return;
    evento.preventDefault();
    evento.stopPropagation();
  }

  return (
    <div ref={lista} onClickCapture={frenarSiSeCorrio} className="flex flex-col gap-4">
      {/* Está siempre en la página, para que el lector de pantalla anuncie el cambio. */}
      <div
        ref={aviso}
        tabIndex={-1}
        className={
          ultimo
            ? "sticky top-25 z-20 border border-tarjeta outline-none focus-visible:ring-3 focus-visible:ring-texto-suave"
            : "sr-only"
        }
      >
        <Aviso tipo={ultimo?.tipo ?? "bien"}>
          {ultimo && (
            <>
              {ultimo.texto}
              <Link href={ultimo.link} className={LINK_EN_AVISO}>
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
            conEstado={conEstado}
            cambiar={cambiar}
            onCambio={(hasta, cambio) =>
              setUltimo({
                ...avisoDeCambio(pedido.id, hasta, cambio),
                link: direccionDePedido(pedido.id, pedido.estado),
              })
            }
          />
        </div>
      ))}
    </div>
  );
}
