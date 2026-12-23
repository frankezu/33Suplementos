"use client";

import { useState } from "react";
import { CLASES_BOTON } from "@/components/layout/boton-link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ErroresCliente } from "@/lib/errores-cliente";
import type { Cliente } from "@/lib/validaciones";

type CheckoutFormProps = {
  enviando: boolean;
  /** Hay productos por resolver en el carrito. */
  bloqueado: boolean;
  error: string | null;
  /** Devuelve los campos que el servidor rechazó, o un objeto vacío. */
  onEnviar: (cliente: Cliente) => Promise<ErroresCliente>;
};

const CAMPOS = [
  {
    name: "nombre",
    label: "Nombre y apellido",
    placeholder: "Juan Pérez",
    type: "text",
    autoComplete: "name",
  },
  {
    name: "mail",
    label: "Mail",
    placeholder: "nombre@ejemplo.com",
    type: "email",
    autoComplete: "email",
  },
  {
    name: "whatsapp",
    label: "WhatsApp",
    placeholder: "+54 9 11 1234-5678",
    type: "tel",
    autoComplete: "tel",
  },
  {
    name: "dni",
    label: "DNI",
    placeholder: "12.345.678",
    type: "text",
    inputMode: "numeric",
    autoComplete: "off",
  },
] as const;

export function CheckoutForm({ enviando, bloqueado, error, onEnviar }: CheckoutFormProps) {
  const [errores, setErrores] = useState<ErroresCliente>({});

  async function enviar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const texto = (campo: string) => String(datos.get(campo) ?? "");
    setErrores({});
    const rechazados = await onEnviar({
      nombre: texto("nombre"),
      mail: texto("mail"),
      whatsapp: texto("whatsapp"),
      dni: texto("dni"),
    });
    setErrores(rechazados);
    const primero = CAMPOS.find(({ name }) => rechazados[name]);
    if (primero) formulario.querySelector<HTMLInputElement>(`#${primero.name}`)?.focus();
  }

  // noValidate: los mensajes son los nuestros, no los del navegador.
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
      <h2 className="font-titulo text-2xl leading-none font-bold tracking-tight">Tus datos</h2>
      {CAMPOS.map(({ label, ...campo }) => {
        const mensaje = errores[campo.name];
        const idError = `${campo.name}-error`;
        return (
          <div key={campo.name} className="flex flex-col gap-2">
            <Label htmlFor={campo.name}>{label}</Label>
            <Input
              id={campo.name}
              required
              aria-invalid={mensaje ? true : undefined}
              aria-describedby={mensaje ? idError : undefined}
              onChange={() => {
                if (mensaje) setErrores((previos) => ({ ...previos, [campo.name]: undefined }));
              }}
              className="h-12 border-texto-suave/45 bg-fondo/40 px-3.5 placeholder:text-texto-suave/70 focus-visible:border-texto-suave focus-visible:ring-texto-suave/50 md:text-base dark:bg-fondo/40"
              {...campo}
            />
            {mensaje && (
              <p id={idError} className="text-sm text-destructive">
                {mensaje}
              </p>
            )}
          </div>
        );
      })}
      <p role="alert" className="text-sm text-destructive empty:hidden">
        {error}
      </p>
      <button
        type="submit"
        disabled={enviando || bloqueado}
        className={`mt-2 ${CLASES_BOTON} sm:w-full`}
      >
        {enviando ? "Enviando…" : "Confirmar pedido"}
      </button>
    </form>
  );
}
