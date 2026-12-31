"use client";

import { useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { llamar } from "@/components/admin/llamar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { FOCO } from "@/components/layout/foco";
import { Campo } from "@/components/ui/campo";
import { MAIL_INVALIDO, pareceMail } from "@/lib/admin/ingreso";
import { cn } from "@/lib/utils";
import { entrarAdmin, pedirCodigoAdmin } from "./acciones";

// Acá el campo y los botones van sueltos sobre el fondo: el campo en blanco y todos igual de anchos.
const CAMPO = "bg-estante dark:bg-estante";
const COLUMNA = "sm:w-full sm:self-stretch";

export function Formulario() {
  const [mail, setMail] = useState("");
  // "yaTengo": el celular recargó la página mientras se buscaba el código. Pedir otro anula ese.
  const [paso, setPaso] = useState<"mail" | "mandado" | "yaTengo">("mail");
  const [error, setError] = useState<string | null>(null);
  const [errorMail, setErrorMail] = useState<string>();
  const [enviando, enviar] = useTransition();

  function limpiar() {
    setError(null);
    setErrorMail(undefined);
  }

  function pedir(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const campo = evento.currentTarget.elements.namedItem("mail") as HTMLInputElement;
    limpiar();
    enviar(async () => {
      const resultado = await llamar(() => pedirCodigoAdmin(mail));
      if (resultado.ok) return setPaso("mandado");
      if (!resultado.campos?.mail) return setError(resultado.error);
      setErrorMail(resultado.campos.mail);
      campo.focus();
    });
  }

  function escribirCodigo(evento: React.MouseEvent<HTMLButtonElement>) {
    const campo = evento.currentTarget.form!.elements.namedItem("mail") as HTMLInputElement;
    limpiar();
    if (!pareceMail(mail)) {
      setErrorMail(MAIL_INVALIDO);
      return campo.focus();
    }
    // El campo del código y "Entrar" aparecen donde estaban estos botones.
    frenarDobleToque(evento);
    setPaso("yaTengo");
  }

  function ingresar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const campo = evento.currentTarget.elements.namedItem("codigo") as HTMLInputElement;
    limpiar();
    // Si el código sirve, la acción redirige a /admin.
    enviar(async () => {
      const resultado = await llamar(() => entrarAdmin(mail, campo.value));
      if (resultado.ok) return;
      setError(resultado.error);
      campo.focus();
    });
  }

  // method="post": si se envía antes de que cargue la página, el mail no queda en la dirección.
  if (paso === "mail") {
    return (
      <form key="mail" method="post" onSubmit={pedir} noValidate className="flex flex-col gap-4">
        {/* Los márgenes lo acercan al título y lo separan del campo. */}
        <p className="-mt-4 mb-2 text-texto-suave">Te enviamos un código por mail para entrar.</p>
        <Campo
          id="mail"
          name="mail"
          etiqueta="Tu mail"
          type="email"
          autoComplete="email"
          value={mail}
          onChange={(e) => setMail(e.target.value)}
          error={errorMail}
          className={CAMPO}
        />
        <Aviso>{error}</Aviso>
        <button type="submit" disabled={enviando} className={cn(BOTON_PANEL, COLUMNA)}>
          {enviando ? "Enviando…" : "Enviar código"}
        </button>
        <button
          type="button"
          disabled={enviando}
          onClick={escribirCodigo}
          className={cn(BOTON_SECUNDARIO, COLUMNA)}
        >
          Ya tengo un código
        </button>
      </form>
    );
  }

  return (
    <form key="codigo" method="post" onSubmit={ingresar} noValidate className="flex flex-col gap-4">
      <Aviso tipo="info">
        {paso === "mandado"
          ? "Si tu mail está autorizado, el código llega en un minuto. Mirá también en correo no deseado. Si no llega, pedí otro: podés pedir hasta 5 por hora."
          : "Escribí el último código que te llegó. Vence a los 10 minutos."}
      </Aviso>
      <Campo
        id="codigo"
        name="codigo"
        etiqueta="Código"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        className={CAMPO}
      />
      <Aviso>{error}</Aviso>
      <button type="submit" disabled={enviando} className={cn(BOTON_PANEL, COLUMNA)}>
        {enviando ? "Entrando…" : "Entrar"}
      </button>
      <button
        type="button"
        disabled={enviando}
        onClick={() => {
          limpiar();
          setPaso("mail");
        }}
        className={`h-11 text-texto-suave underline underline-offset-4 hover:text-texto ${FOCO}`}
      >
        Pedir otro código
      </button>
    </form>
  );
}
