"use client";

import { LogOut } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BotonConfirmar } from "@/components/admin/boton-confirmar";
import {
  ANCHO_TEXTO,
  BOTON_CANCELAR,
  BOTON_PANEL,
  TARJETA,
  TITULO_BLOQUE,
} from "@/components/admin/clases";
import { ASPECTO_ESTADO } from "@/components/admin/estado";
import { Avisos, EntrarEnOtraPestana } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { textoCerradas, textoSinCerrar } from "@/components/admin/sesiones-cerradas";
import type { Resultado } from "@/lib/admin/accion";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { cn } from "@/lib/utils";

type SesionesProps = {
  /** Cierra todas menos la de este equipo y dice cuántas. */
  cerrar: () => Promise<Resultado<number>>;
};

export function Sesiones({ cerrar }: SesionesProps) {
  const [cerrando, iniciar] = useTransition();
  const [respuesta, setRespuesta] = useState<Resultado<number> | null>(null);
  const resultado = useRef<HTMLDivElement>(null);

  // El resultado sale debajo del botón, al final de la página: el foco lo lleva a la vista.
  useEffect(() => {
    if (respuesta && !cerrando) resultado.current?.focus();
  }, [respuesta, cerrando]);

  function confirmar() {
    iniciar(async () => {
      const nueva = await llamar(cerrar);
      iniciar(() => setRespuesta(nueva));
    });
  }

  return (
    <section aria-labelledby="sesiones" className={TARJETA}>
      <h2 id="sesiones" className={TITULO_BLOQUE}>
        Sesiones
      </h2>
      <p className="text-sm text-texto-suave">
        Si se perdió un celular o entró alguien que no debía, cerrá las sesiones de todos los demás
        equipos. Van a tener que pedir un código para volver a entrar.
      </p>
      <BotonConfirmar
        nombre="Cerrar las demás sesiones"
        confirmar="Sí, cerrar"
        // Sin el margen de la izquierda, y no corrido: "Sí, cerrar" ocupa la misma caja y va lleno.
        // Más chico en pantallas angostas: si no, "No" se sale de la tarjeta.
        className={cn(BOTON_CANCELAR, "pl-0 max-[379px]:text-sm")}
        classNameConfirmar={cn(BOTON_PANEL, ANCHO_TEXTO, ASPECTO_ESTADO.cancelado.lleno)}
        onConfirmar={confirmar}
        disabled={cerrando}
      >
        <LogOut aria-hidden className="max-[359px]:hidden" />
        {cerrando ? "Cerrando…" : "Cerrar las demás sesiones"}
      </BotonConfirmar>
      <Avisos destino={resultado} hay={!!respuesta} esperando={cerrando}>
        {(seVen) => (
          <>
            <Aviso tipo="bien">{seVen && respuesta?.ok && textoCerradas(respuesta.datos)}</Aviso>
            <Aviso>{seVen && respuesta?.ok === false && textoSinCerrar(respuesta.error)}</Aviso>
            {seVen && respuesta?.ok === false && respuesta.error === SIN_SESION && (
              <EntrarEnOtraPestana />
            )}
          </>
        )}
      </Avisos>
    </section>
  );
}
