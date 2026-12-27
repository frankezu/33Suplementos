"use client";

import { Minus, Plus } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LINK_EN_AVISO } from "@/components/admin/clases";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { crearGuardadoStock, type CambiarStock } from "@/components/admin/guardado-stock";
import { MAXIMO_STOCK } from "@/lib/admin/numeros";
import { SIN_SESION_STOCK } from "@/lib/admin/sin-sesion";
import { cn } from "@/lib/utils";

type StockProps = {
  id: number;
  /** Producto y opción, para lectores de pantalla. */
  nombre: string;
  /** El precio de hoy, ya escrito. */
  precio: string;
  /** El de antes, si hay una oferta. */
  antes?: string;
  stock: number;
  cambiar: CambiarStock;
  /** El nombre de la opción, arriba del precio. */
  children: React.ReactNode;
};

// Con `touch-manipulation`, dos toques seguidos no hacen zoom.
const BOTON =
  "flex size-11 shrink-0 items-center justify-center rounded-lg border border-campo bg-estante touch-manipulation outline-none hover:bg-panel focus-visible:ring-3 focus-visible:ring-accion aria-disabled:cursor-not-allowed aria-disabled:opacity-40 [&_svg]:size-4";

/** El renglón de una opción: nombre, precio y − número +. Cada cambio se guarda en el momento. */
export function Stock({ id, nombre, precio, antes, stock, cambiar, children }: StockProps) {
  const [guardado] = useState(() => crearGuardadoStock(id, stock, cambiar));
  const estado = useSyncExternalStore(guardado.suscribir, guardado.leer, guardado.leer);
  // Lo que se está escribiendo; se guarda recién al salir del campo o con Enter.
  const [escrito, setEscrito] = useState<string | null>(null);
  const { valor, aviso, demorado } = estado;

  useEffect(() => guardado.llego(stock), [guardado, stock]);

  function guardarEscrito() {
    if (escrito === null) return;
    setEscrito(null);
    guardado.escribir(escrito);
  }

  function sumar(delta: 1 | -1) {
    // En el iPhone, tocar un botón puede no sacar el foco del campo.
    guardarEscrito();
    guardado.sumar(delta);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <div className="mr-1 min-w-0 flex-1 leading-5.5">
          {children}
          {/* Mide siempre lo mismo: "Sin stock" y "Guardando…" ocupan el lugar del precio de antes.
              En un teléfono angosto no entran al lado: alcanza con el 0 en rojo, y "Guardando…"
              va en lugar del precio. */}
          <p className="flex flex-col whitespace-nowrap min-[380px]:h-5.5 min-[380px]:flex-row min-[380px]:items-baseline min-[380px]:gap-1.5">
            <span className={cn("font-bold", demorado && "max-[380px]:sr-only")}>{precio}</span>
            {demorado ? (
              <span className="truncate text-xs/5.5 text-texto-suave">Guardando…</span>
            ) : (
              valor === 0 && (
                <span className="text-sm/5.5 font-bold text-cancelado-claro max-[380px]:sr-only">
                  Sin stock
                </span>
              )
            )}
            {antes && (
              <s
                className={cn(
                  "text-sm/5.5 text-texto-suave",
                  (demorado || valor === 0) && "min-[380px]:sr-only",
                )}
              >
                <span className="sr-only">Antes </span>
                {antes}
              </s>
            )}
          </p>
        </div>
        {/* aria-disabled y no disabled: al llegar al tope, conserva el foco. */}
        <button
          type="button"
          className={BOTON}
          aria-label={`Restar uno al stock de ${nombre}`}
          aria-disabled={valor === 0}
          onClick={() => sumar(-1)}
        >
          <Minus aria-hidden />
        </button>
        {/* La letra de 16 px evita el zoom del iPhone. */}
        <input
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          aria-label={`Stock de ${nombre}`}
          value={escrito ?? valor}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setEscrito(e.target.value)}
          onBlur={guardarEscrito}
          onKeyDown={(e) => {
            // Al salir se guarda. Si el foco quedara, el próximo toque no selecciona el número y lo
            // nuevo se escribe al lado: 300 sobre 3 daba 3300.
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className={cn(
            "h-11 w-14 shrink-0 rounded-lg border border-campo bg-fondo/40 text-center text-lg font-bold outline-none focus-visible:border-texto-suave focus-visible:ring-3 focus-visible:ring-texto-suave/50",
            valor === 0 && escrito === null && "border-cancelado-claro text-cancelado-claro",
          )}
        />
        <button
          type="button"
          className={BOTON}
          aria-label={`Sumar uno al stock de ${nombre}`}
          aria-disabled={valor >= MAXIMO_STOCK}
          onClick={() => sumar(1)}
        >
          <Plus aria-hidden />
        </button>
      </div>
      {/* Está siempre en la página, para que el lector de pantalla anuncie el cambio. */}
      <p role="status" className={aviso ? "bg-pendiente-hondo p-3" : "sr-only"}>
        {aviso ?? (estado.guardado !== null && `Stock guardado de ${nombre}: ${estado.guardado}.`)}
        {/* Adentro del aviso y no como botón: corre lo de abajo lo menos posible. */}
        {aviso === SIN_SESION_STOCK && <EntrarEnOtraPestana className={LINK_EN_AVISO} />}
      </p>
    </div>
  );
}
