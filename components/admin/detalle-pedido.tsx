"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Aviso } from "@/components/admin/aviso";
import { FilaGuardar } from "@/components/admin/barra-guardar";
import { BotonWhatsApp } from "@/components/admin/boton-whatsapp";
import { ANCHO_TEXTO, BOTON_SECUNDARIO, TARJETA } from "@/components/admin/clases";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { ItemPedido } from "@/components/admin/item-pedido";
import { PasosPedido, useGuardar, type CambiarEstado } from "@/components/admin/pasos-pedido";
import { FOCO } from "@/components/layout/foco";
import { CLASES_CAMPO_SUELTO } from "@/components/ui/campo";
import { Label } from "@/components/ui/label";
import type { Resultado } from "@/lib/admin/accion";
import {
  avisoDeCambio,
  avisoFaltantes,
  faltantes,
  PASOS_PEDIDO,
  type AvisoDeCambio,
  type EstadoPedido,
  type PedidoAdmin,
} from "@/lib/admin/estados";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import { completarNumero, textoTelefono } from "@/lib/contacto";
import { formatearPesos } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { linkWhatsApp, textoAlCliente } from "@/lib/whatsapp";

type DetallePedidoProps = {
  pedido: PedidoAdmin;
  cambiar: CambiarEstado;
  guardarNotas: (entrada: { id: number; notas: string }) => Promise<Resultado>;
};

function Dato({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-texto-suave">{nombre}</dt>
      <dd className="min-w-0 text-right wrap-break-word">{children}</dd>
    </div>
  );
}

type Lugar = "estado" | "notas" | "cancelar";

/** Cómo salió un cambio de estado, al lado del botón que se tocó. */
function ComoSalio({ cambio, error }: { cambio: AvisoDeCambio | null; error: string | null }) {
  const resultado = useRef<HTMLDivElement>(null);

  // El botón que se tocó ya no está: el foco va al resultado y no queda en la nada.
  useEffect(() => {
    if (cambio) resultado.current?.focus();
  }, [cambio]);

  return (
    <>
      {/* Sin resultado no ocupa lugar, pero el aviso sigue en la página. */}
      <div ref={resultado} tabIndex={-1} className={cambio ? FOCO : "contents"}>
        <Aviso tipo={cambio?.tipo ?? "bien"}>{cambio?.texto}</Aviso>
      </div>
      <Aviso>{error}</Aviso>
      {error === SIN_SESION && <EntrarEnOtraPestana />}
    </>
  );
}

export function DetallePedido({ pedido, cambiar, guardarNotas }: DetallePedidoProps) {
  const { id, estado } = pedido;
  const { guardando, pasandoA, error, guardar } = useGuardar();
  // El error se muestra al lado del botón que se tocó.
  const [tocado, setTocado] = useState<Lugar>("estado");
  // El resultado queda donde salió aunque después se toque otra cosa, como guardar las notas.
  const [cambio, setCambio] = useState<(AvisoDeCambio & { lugar: Lugar }) | null>(null);
  // Vive acá: cambiar el estado vuelve a traer el pedido y lo escrito sin guardar tiene que seguir.
  const [notas, setNotas] = useState(pedido.notas);
  const [recibidas, setRecibidas] = useState(pedido.notas);
  const [guardadas, setGuardadas] = useState<string | null>(null);

  // Llegaron otras notas (se cambiaron en otro teléfono): se toman si acá nadie tocó las de antes.
  // Si no, "Guardar notas" pisaría las ajenas sin avisar. La base las guarda sin espacios de más.
  if (pedido.notas !== recibidas) {
    setRecibidas(pedido.notas);
    if (notas.trim() === recibidas.trim()) setNotas(pedido.notas);
  }

  // Si se siguió escribiendo mientras se guardaba, lo último no se guardó.
  const lasGuardo = guardadas === notas;
  const pasos = PASOS_PEDIDO[estado];
  const numero = completarNumero(pedido.whatsapp);
  const whatsapp = linkWhatsApp(numero, textoAlCliente(pedido.nombre, id));

  function pasarA(hasta: EstadoPedido) {
    const lugar = hasta === "cancelado" ? "cancelar" : "estado";
    setTocado(lugar);
    setCambio(null);
    guardar(
      () => cambiar({ id, desde: estado, hasta }),
      (datos) => setCambio({ ...avisoDeCambio(id, hasta, datos), lugar }),
      hasta,
    );
  }

  function guardarLasNotas(evento: React.FormEvent) {
    evento.preventDefault();
    setTocado("notas");
    setGuardadas(null);
    guardar(
      () => guardarNotas({ id, notas }),
      () => setGuardadas(notas),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Aviso tipo="ojo">{avisoFaltantes(faltantes(pedido))}</Aviso>

      <section aria-label="Cliente" className={TARJETA}>
        <p className="text-lg font-bold wrap-break-word">{pedido.nombre}</p>
        <dl className="flex flex-col gap-1">
          <Dato nombre="DNI">{pedido.dni}</Dato>
          <Dato nombre="WhatsApp">{textoTelefono(numero)}</Dato>
        </dl>
        {whatsapp && <BotonWhatsApp href={whatsapp} />}
      </section>

      <section aria-label="Compra" className={TARJETA}>
        <ul className="flex flex-col gap-2">
          {pedido.items.map((item) => (
            <li key={item.varianteId} className="flex justify-between gap-3">
              <ItemPedido item={item} />
              <span>{formatearPesos(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 flex flex-col gap-1">
          <Dato nombre="Subtotal">{formatearPesos(pedido.subtotal)}</Dato>
          <Dato nombre="Descuento">
            {pedido.descuento > 0 && "−"}
            {formatearPesos(pedido.descuento)}
          </Dato>
          <div className="flex justify-between gap-3 text-lg font-bold">
            <dt>Total</dt>
            <dd>{formatearPesos(pedido.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-col gap-3 py-2">
        <PasosPedido
          pasos={pasos.filter(({ tipo }) => tipo !== "cancelar")}
          guardando={guardando}
          pasandoA={pasandoA}
          onPaso={pasarA}
        />
        <ComoSalio
          cambio={cambio?.lugar === "estado" ? cambio : null}
          error={tocado === "estado" ? error : null}
        />
      </div>

      <form method="post" onSubmit={guardarLasNotas} className={TARJETA}>
        <Label htmlFor="notas">Notas</Label>
        <textarea
          id="notas"
          rows={4}
          maxLength={1000}
          value={notas}
          onChange={(e) => {
            setNotas(e.target.value);
            setGuardadas(null);
          }}
          className={cn(CLASES_CAMPO_SUELTO, "h-auto py-3")}
        />
        <FilaGuardar
          // La base las guarda sin espacios de más: agregar uno no es un cambio.
          sinGuardar={notas.trim() !== pedido.notas.trim()}
          guardado={lasGuardo}
          // Angosto, para que "Guardado" entre al lado a 320 px.
          className="gap-2 [&>button]:w-auto [&>button]:px-2 min-[380px]:[&>button]:px-4"
        >
          <button
            type="submit"
            disabled={guardando}
            className={cn(BOTON_SECUNDARIO, ANCHO_TEXTO)}
          >
            <Check aria-hidden strokeWidth={2.5} className="text-pagado" />
            Guardar notas
          </button>
        </FilaGuardar>
        {/* A la vista va al lado del botón: así guardar no corre nada. */}
        <p role="status" className="sr-only">
          {lasGuardo && "Notas guardadas."}
        </p>
        <Aviso>{tocado === "notas" && error}</Aviso>
        {tocado === "notas" && error === SIN_SESION && <EntrarEnOtraPestana />}
      </form>

      <div className="flex flex-col gap-3">
        <PasosPedido
          pasos={pasos.filter(({ tipo }) => tipo === "cancelar")}
          guardando={guardando}
          pasandoA={pasandoA}
          onPaso={pasarA}
        />
        <ComoSalio
          cambio={cambio?.lugar === "cancelar" ? cambio : null}
          error={tocado === "cancelar" ? error : null}
        />
      </div>
    </div>
  );
}
