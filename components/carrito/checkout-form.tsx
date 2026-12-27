"use client";

import { useState } from "react";
import { CLASES_BOTON } from "@/components/layout/boton-link";
import { Campo } from "@/components/ui/campo";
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
    placeholder: "11 1234-5678",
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
      <h2 className="font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca">Tus datos</h2>
      {CAMPOS.map(({ label, ...campo }) => {
        const mensaje = errores[campo.name];
        return (
          <Campo
            key={campo.name}
            id={campo.name}
            etiqueta={label}
            error={mensaje}
            required
            onChange={() => {
              if (mensaje) setErrores((previos) => ({ ...previos, [campo.name]: undefined }));
            }}
            {...campo}
          />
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
