"use client";

import { X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { startTransition, useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { ANCHO_TEXTO, BOTON_LIVIANO, BOTON_SECUNDARIO, TENUE } from "@/components/admin/clases";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { PESTANA_REPETIDA } from "@/components/admin/ir";
import { ListaPedidos } from "@/components/admin/lista-pedidos";
import { llamar } from "@/components/admin/llamar";
import type { CambiarEstado } from "@/components/admin/pasos-pedido";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { CLASES_CAMPO_SUELTO } from "@/components/ui/campo";
import type { Resultado } from "@/lib/admin/accion";
import { leerBusqueda, MAX_RESULTADOS } from "@/lib/admin/busqueda";
import { YA_CAMBIO, type PedidoDeLista } from "@/lib/admin/estados";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { cn } from "@/lib/utils";

type BuscadorPedidosProps = {
  buscar: (texto: string) => Promise<Resultado<PedidoDeLista[]>>;
  cambiar: CambiarEstado;
  /** Las pestañas y su lista: se ven mientras no haya una búsqueda. */
  children: React.ReactNode;
};

type Encontrados = { numero: number; texto: string; pedidos: PedidoDeLista[] };

function contar(cuantos: number) {
  if (cuantos === 0) return "No encontramos pedidos con ese número o nombre.";
  if (cuantos === MAX_RESULTADOS) return `Los ${cuantos} más nuevos`;
  return cuantos === 1 ? "1 pedido" : `${cuantos} pedidos`;
}

/** Busca en todos los estados. Lo buscado son datos de clientes: no pasa por la dirección. */
export function BuscadorPedidos({ buscar, cambiar, children }: BuscadorPedidosProps) {
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState<Encontrados | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, iniciar] = useTransition();
  const campo = useRef<HTMLInputElement>(null);
  /** El número de la última búsqueda: si llega tarde la respuesta de otra, no se muestra. */
  const ultima = useRef(0);

  function limpiar() {
    setTexto("");
    setError(null);
    setEncontrados(null);
  }

  function borrar() {
    ultima.current++;
    limpiar();
  }

  // Se fue a otra pestaña (con "Pedidos", en el encabezado, o volviendo atrás): se la muestra.
  const direccion = useSearchParams().toString();
  const [vista, setVista] = useState(direccion);
  if (direccion !== vista) {
    setVista(direccion);
    limpiar();
  }
  // Y si había una búsqueda en curso, ya no se espera.
  useEffect(() => {
    ultima.current++;
  }, [direccion]);

  // "Pedidos", en el encabezado, cuando ya se está en esa dirección.
  const alRepetirPestana = useEffectEvent(() => {
    if (!direccion) borrar();
  });
  useEffect(() => {
    const cerrar = () => alRepetirPestana();
    window.addEventListener(PESTANA_REPETIDA, cerrar);
    return () => window.removeEventListener(PESTANA_REPETIDA, cerrar);
  }, []);

  function buscarTexto(evento: React.FormEvent) {
    evento.preventDefault();
    if (!texto.trim()) return borrar();
    if (!leerBusqueda(texto)) {
      // Lo que se buscó antes ya no es lo que dice el campo.
      ultima.current++;
      setEncontrados(null);
      return setError("Escribí el número del pedido o al menos dos letras del nombre.");
    }
    // Cierra el teclado del teléfono, que tapa los resultados.
    campo.current?.blur();
    const numero = ++ultima.current;
    setError(null);
    iniciar(async () => {
      const resultado = await llamar(() => buscar(texto));
      if (numero !== ultima.current) return;
      iniciar(() => {
        if (resultado.ok) setEncontrados({ numero, texto, pedidos: resultado.datos });
        else setError(resultado.error);
      });
    });
  }

  /** Busca de nuevo antes de terminar: así el aviso y el pedido cambiado aparecen juntos. */
  async function cambiarYBuscar(
    { numero, texto }: Encontrados,
    entrada: Parameters<CambiarEstado>[0],
  ) {
    const resultado = await cambiar(entrada);
    // Si ya había cambiado en otro lado, lo que se ve es viejo: también se busca de nuevo.
    if (!resultado.ok && resultado.error !== YA_CAMBIO) return resultado;
    const nuevos = await llamar(() => buscar(texto));
    startTransition(() =>
      setEncontrados((actual) => {
        // Mientras tanto se buscó otra cosa o se borró la búsqueda.
        if (actual?.numero !== numero) return actual;
        if (nuevos.ok) return { ...actual, pedidos: nuevos.datos };
        if (!resultado.ok) return actual;
        // El cambio ya está hecho: si no se pudo buscar, se anota acá.
        const pedidos = actual.pedidos.map((pedido) =>
          pedido.id === entrada.id ? { ...pedido, estado: entrada.hasta } : pedido,
        );
        return { ...actual, pedidos };
      }),
    );
    // La tarjeta ya muestra cómo quedó: no hace falta actualizar la página.
    if (!resultado.ok && nuevos.ok) return { ...resultado, error: "Este pedido ya había cambiado. Así quedó." };
    return resultado;
  }

  return (
    <>
      <form role="search" method="post" onSubmit={buscarTexto} className="flex gap-2">
        <label htmlFor="buscar-pedido" className="sr-only">
          Buscar un pedido por número o nombre
        </label>
        <input
          ref={campo}
          id="buscar-pedido"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={100}
          placeholder="Número o nombre"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className={cn(
            CLASES_CAMPO_SUELTO,
            "flex-1 bg-estante placeholder:text-texto-suave/70 dark:bg-estante [&::-webkit-search-cancel-button]:hidden",
          )}
        />
        <button type="submit" className={cn(BOTON_SECUNDARIO, ANCHO_TEXTO, "min-h-12")}>
          Buscar
        </button>
      </form>
      <Aviso>{error}</Aviso>
      {error === SIN_SESION && <EntrarEnOtraPestana />}
      {/* El alto mínimo deja lugar para bajar aunque la lista sea corta: si no, al pasar a una así
        las pestañas y el buscador se correrían bajo el dedo. */}
      <div
        aria-busy={buscando}
        className={cn(
          "flex min-h-[calc(100dvh-9rem)] flex-col gap-4",
          TENUE,
          buscando && "opacity-50 delay-150",
        )}
      >
        {/* Está siempre en la página, para que el lector de pantalla anuncie el resultado. */}
        <div
          className={
            encontrados ? "flex flex-wrap items-center justify-between gap-x-3" : "contents"
          }
        >
          <p role="status" className="text-texto-suave empty:sr-only">
            {encontrados && contar(encontrados.pedidos.length)}
          </p>
          {encontrados && (
            <button
              type="button"
              onClick={(evento) => {
                // En su lugar aparecen las pestañas.
                frenarDobleToque(evento);
                borrar();
                // Con el teclado no se pierde el lugar; en el teléfono, no se abre el teclado.
                if (evento.detail === 0) campo.current?.focus();
              }}
              className={cn(BOTON_LIVIANO, "-mx-2")}
            >
              <X aria-hidden className="text-texto-suave" />
              Borrar búsqueda
            </button>
          )}
        </div>
        {encontrados
          ? encontrados.pedidos.length > 0 && (
              // Con la clave, el aviso del último cambio no pasa de una búsqueda a otra.
              <ListaPedidos
                key={encontrados.numero}
                pedidos={encontrados.pedidos}
                conEstado
                cambiar={(entrada) => cambiarYBuscar(encontrados, entrada)}
              />
            )
          : children}
      </div>
    </>
  );
}
