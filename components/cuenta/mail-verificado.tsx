"use client";

import { ShieldCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Campo } from "@/components/ui/campo";
import { cn } from "@/lib/utils";
import type { Verificacion } from "./use-verificacion";

type MailVerificadoProps = {
  verificacion: Verificacion;
  /** Lo que el servidor rechazó del mail al revisar la compra. */
  errorMail?: string;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
  /** Lo que se le ofrece a quien no recibe el código. */
  textoWhatsApp: string;
};

const LINK =
  "rounded-sm underline underline-offset-4 outline-offset-2 outline-current hover:decoration-2 focus-visible:outline-2 disabled:opacity-50";
/** Adentro de un renglón: se toca en 44 px sin separar los renglones. */
const LINK_EN_TEXTO = `${LINK} relative text-sm before:absolute before:inset-x-0 before:-inset-y-3`;
/** Solo en su renglón. */
const LINK_SUELTO = `${LINK} flex min-h-11 items-center text-sm`;

const BOTON_CHICO =
  "contorno-boton letra-boton flex min-h-11 items-center rounded-lg px-3.5 text-[0.8125rem] outline-none hover:[--contorno:var(--texto)] focus-visible:ring-3 focus-visible:ring-texto-suave disabled:opacity-50";

/** Con un link para que la venta no se pierda: si no llega el código, no se puede comprar solo. */
export function LinkAyuda({ href, children }: { href: string | null; children: React.ReactNode }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_SUELTO}>
      {children}
    </a>
  );
}

/** Un link que es un botón: hace algo en la misma página. */
export function BotonComoLink({ className, ...props }: React.ComponentProps<"button">) {
  return <button type="button" className={cn(LINK_EN_TEXTO, className)} {...props} />;
}

/** El campo del mail, la casilla del código o el mail ya verificado, según el paso. */
export function MailVerificado(p: MailVerificadoProps) {
  const { verificacion: v, linkWhatsApp, textoWhatsApp } = p;
  const errorMail = p.errorMail ?? v.errorMail ?? undefined;
  const verificado = v.estado === "verificado";
  return (
    <div className="flex flex-col gap-2">
      {/* Siempre en la página: un aviso que aparece junto con su texto, algunos lectores no lo leen. */}
      <p role="status" className="sr-only">
        {verificado && "Mail verificado."}
        {v.estado === "esperando código" && `Te enviamos un código a ${v.mail}.`}
      </p>
      {v.estado === "esperando código" ? (
        <Codigo v={v} linkWhatsApp={linkWhatsApp} textoWhatsApp={textoWhatsApp} />
      ) : verificado && !v.editando ? (
        <>
          <p className="text-sm leading-none font-medium">Mail</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="font-bold wrap-anywhere">{v.mail}</p>
            <Verificado />
            <BotonComoLink
              onClick={v.cambiarMail}
              disabled={v.ocupado}
              className="sm:ml-auto"
            >
              Cambiar mail
            </BotonComoLink>
          </div>
        </>
      ) : (
        <CampoMail v={v} errorMail={errorMail} />
      )}
      {v.error && (
        <div role="alert" className="text-sm text-destructive">
          <p>{v.error}</p>
          <LinkAyuda href={linkWhatsApp}>{textoWhatsApp}</LinkAyuda>
        </div>
      )}
    </div>
  );
}

function Verificado() {
  return (
    <span className="flex items-center gap-1 text-sm font-medium text-confirmar">
      <ShieldCheck aria-hidden className="size-4" /> Verificado
    </span>
  );
}

function CampoMail({ v, errorMail }: { v: Verificacion; errorMail?: string }) {
  const campo = useRef<HTMLInputElement>(null);
  const corregir = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Lo que rechaza la compra lo enfoca el formulario: puede haber otro campo con error más arriba.
    if (v.editando || v.errorMail) campo.current?.focus();
  }, [v.editando, v.errorMail]);
  useEffect(() => {
    if (v.sugerencia) corregir.current?.focus();
  }, [v.sugerencia]);

  return (
    <>
      <div className="relative">
        <Campo
          ref={campo}
          id="mail"
          name="mail"
          etiqueta="Mail"
          type="email"
          autoComplete="email"
          placeholder="nombre@ejemplo.com"
          required
          value={v.mail}
          readOnly={v.ocupado}
          onChange={(evento) => v.cambiar(evento.target.value)}
          error={errorMail}
        />
        {v.estado === "verificado" && (
          <div className="absolute -top-0.5 right-0">
            <Verificado />
          </div>
        )}
      </div>
      {v.sugerencia && (
        <div role="alert" className="flex flex-col gap-3 pt-1">
          <p>
            ¿Quisiste decir <strong className="wrap-anywhere">{v.sugerencia}</strong>?
          </p>
          <div className="flex flex-wrap gap-2.5">
            {/* Las dos siguen y envían el código. */}
            <button
              ref={corregir}
              type="button"
              className={BOTON_CHICO}
              onClick={(evento) => {
                frenarDobleToque(evento.nativeEvent);
                void v.aceptarSugerencia();
              }}
            >
              Sí, corregir
            </button>
            <button
              type="button"
              className={BOTON_CHICO}
              onClick={(evento) => {
                frenarDobleToque(evento.nativeEvent);
                void v.dejarComoEsta();
              }}
            >
              Está bien así
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Codigo({
  v,
  linkWhatsApp,
  textoWhatsApp,
}: Pick<MailVerificadoProps, "linkWhatsApp" | "textoWhatsApp"> & { v: Verificacion }) {
  const casilla = useRef<HTMLInputElement>(null);

  // Al aparecer, y con cada error: lo que sigue es escribir ahí.
  useEffect(() => {
    casilla.current?.focus();
    casilla.current?.select();
  }, [v.errorCodigo]);

  return (
    <>
      <p>
        Te enviamos un código a <strong className="wrap-anywhere">{v.mail}</strong>.{" "}
        <BotonComoLink onClick={v.cambiarMail} disabled={v.ocupado} className="whitespace-nowrap">
          Cambiar mail
        </BotonComoLink>
      </p>
      <div className="mt-2">
        <Campo
          ref={casilla}
          id="codigo"
          name="codigo"
          etiqueta="Código"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={20}
          required
          value={v.codigo}
          onChange={(evento) => v.escribirCodigo(evento.target.value)}
          error={v.errorCodigo ?? undefined}
          className="text-xl tracking-[0.12em] md:text-xl"
        />
      </div>
      <p className="text-sm text-texto-suave">Mirá también en correo no deseado.</p>
      <p role="status" className="text-sm empty:hidden">
        {v.aviso}
      </p>
      <div className="-my-1 flex flex-wrap gap-x-5">
        <button
          type="button"
          disabled={v.ocupado}
          className={LINK_SUELTO}
          onClick={(evento) => {
            frenarDobleToque(evento.nativeEvent);
            void v.otroCodigo();
          }}
        >
          Enviar otro código
        </button>
        <LinkAyuda href={linkWhatsApp}>¿No te llega? {textoWhatsApp}</LinkAyuda>
      </div>
    </>
  );
}
