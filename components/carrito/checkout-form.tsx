"use client";

import { useState } from "react";
import type { Cuenta } from "@/app/api/cuenta/route";
import { BotonPaso } from "@/components/cuenta/boton-paso";
import { BotonComoLink, LinkAyuda, MailVerificado } from "@/components/cuenta/mail-verificado";
import { useVerificacion } from "@/components/cuenta/use-verificacion";
import { Campo } from "@/components/ui/campo";
import type { ErroresCliente } from "@/lib/errores-cliente";
import {
  completarBorrador,
  leerBorrador,
  mismoMail,
  type EstadoDelMail,
} from "@/lib/pedidos/borrador";
import type { Cliente } from "@/lib/validaciones";

/** Un mensaje general. Con `whatsapp`, abajo va el link para escribir. */
export type ErrorCompra = { texto: string; whatsapp?: boolean };

/** Lo que contestó el servidor, con los campos que rechazó. */
export type Revision = { paso: "seguir" | "verificado" | "frenar"; errores: ErroresCliente };
export type Envio = { faltaIngresar?: boolean; errores: ErroresCliente };

type CheckoutFormProps = {
  /** La cuenta iniciada: no se pide el mail, y los datos de la última compra ya van escritos. */
  cuenta: Cuenta | null;
  enviando: boolean;
  /** Hay productos por resolver en el carrito. */
  bloqueado: boolean;
  error: ErrorCompra | null;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
  /** Antes de enviar el código: que la compra se pueda hacer. */
  onRevisar: (cliente: Cliente) => Promise<Revision>;
  onEnviar: (cliente: Cliente) => Promise<Envio>;
  /** Si falla, la cuenta sigue iniciada. */
  onOtraCuenta: () => Promise<void>;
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

const TEXTO_DEL_BOTON: Record<EstadoDelMail, { quieto: string; ocupado: string }> = {
  "sin verificar": { quieto: "Enviar código", ocupado: "Enviando código…" },
  "esperando código": { quieto: "Verificar", ocupado: "Verificando…" },
  verificado: { quieto: "Confirmar pedido", ocupado: "Enviando…" },
};

/** Lo de la última compra. Si se recargó la página a mitad de camino, lo que se estaba escribiendo. */
function datosIniciales(cuenta: Cuenta | null) {
  const borrador = leerBorrador();
  const escrito = !cuenta || (borrador && mismoMail(borrador.mail, cuenta.mail)) ? borrador : null;
  return {
    nombre: escrito?.nombre || cuenta?.datos?.nombre || "",
    whatsapp: escrito?.whatsapp || cuenta?.datos?.whatsapp || "",
    dni: cuenta?.datos?.dni ?? "",
  };
}

/** Se monta solo en el navegador: arranca con lo guardado ahí. */
export function CheckoutForm(props: CheckoutFormProps) {
  const { cuenta, enviando, bloqueado, error, linkWhatsApp, onRevisar, onEnviar } = props;
  const [datos, setDatos] = useState(() => datosIniciales(cuenta));
  const [errores, setErrores] = useState<ErroresCliente>({});
  const verificacion = useVerificacion({
    verificado: cuenta?.mail ?? null,
    async revisar(mail) {
      completarBorrador({ nombre: datos.nombre, whatsapp: datos.whatsapp, mail });
      const { paso, errores } = await onRevisar({ ...datos, mail });
      mostrar(errores);
      return paso;
    },
  });
  const { estado, mail } = verificacion;
  const ocupado = enviando || verificacion.ocupado;

  /** El foco va al primero. */
  function mostrar(rechazados: ErroresCliente) {
    setErrores(rechazados);
    const primero = [...CAMPOS.map(({ name }) => name), "mail" as const].find(
      (name) => rechazados[name],
    );
    if (primero) document.getElementById(primero)?.focus();
  }

  async function avanzar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (ocupado || bloqueado) return;
    setErrores({});
    if (estado !== "verificado") return verificacion.avanzar();
    completarBorrador({ nombre: datos.nombre, whatsapp: datos.whatsapp, mail });
    const { faltaIngresar, errores } = await onEnviar({ ...datos, mail });
    if (faltaIngresar) verificacion.empezarDeNuevo();
    mostrar(errores);
  }

  const texto = TEXTO_DEL_BOTON[estado];
  // noValidate: los mensajes son los nuestros, no los del navegador.
  return (
    <form onSubmit={avanzar} noValidate className="flex flex-col gap-4">
      <h2 className="font-marca text-[1.2rem] leading-[1.12] font-bold tracking-marca">Tus datos</h2>
      {CAMPOS.map(({ label, ...campo }) => (
        <Campo
          key={campo.name}
          id={campo.name}
          etiqueta={label}
          error={errores[campo.name]}
          required
          value={datos[campo.name]}
          onChange={(evento) => {
            const { value } = evento.target;
            setDatos((previos) => ({ ...previos, [campo.name]: value }));
            setErrores((previos) => ({ ...previos, [campo.name]: undefined }));
          }}
          {...campo}
        />
      ))}
      {cuenta ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1">
          <p>
            Comprás con <strong className="wrap-anywhere">{cuenta.mail}</strong>
          </p>
          <UsarOtraCuenta disabled={ocupado} salir={props.onOtraCuenta} />
        </div>
      ) : (
        <MailVerificado
          verificacion={{
            ...verificacion,
            cambiar(nuevo) {
              verificacion.cambiar(nuevo);
              setErrores((previos) => ({ ...previos, mail: undefined }));
            },
          }}
          errorMail={errores.mail}
          linkWhatsApp={linkWhatsApp}
          textoWhatsApp="Pedilo por WhatsApp"
        />
      )}
      <div role="alert" className="text-sm text-destructive empty:hidden">
        {error && <p>{error.texto}</p>}
        {error?.whatsapp && <LinkAyuda href={linkWhatsApp}>Escribinos por WhatsApp</LinkAyuda>}
      </div>
      <div className="mt-2 flex flex-col gap-4">
        <BotonPaso
          estado={estado}
          texto={ocupado ? texto.ocupado : texto.quieto}
          ocupado={ocupado}
          disabled={bloqueado || verificacion.sugerencia !== null}
          aria-describedby={estado === "sin verificar" ? "sobre-el-codigo" : undefined}
        />
        {estado === "sin verificar" && <SobreElCodigo />}
      </div>
    </form>
  );
}

function UsarOtraCuenta({ disabled, salir }: { disabled: boolean; salir: () => Promise<void> }) {
  const [paso, setPaso] = useState<"quieto" | "saliendo" | "falló">("quieto");
  return (
    <>
      <BotonComoLink
        disabled={disabled || paso === "saliendo"}
        onClick={() => {
          setPaso("saliendo");
          salir().catch(() => setPaso("falló"));
        }}
      >
        {paso === "saliendo" ? "Cerrando sesión…" : "Usar otra cuenta"}
      </BotonComoLink>
      <p role="alert" className="w-full text-sm text-destructive empty:hidden">
        {paso === "falló" && "No pudimos cerrar la sesión. Probá de nuevo."}
      </p>
    </>
  );
}

/** Qué pasa al tocar "Enviar código". Antes de tocarlo no hay ninguno en camino. */
export function SobreElCodigo() {
  return (
    <p id="sobre-el-codigo" className="text-center text-sm text-balance text-texto-suave">
      Al tocar el botón te llega un código, para verificar que tu mail existe.
    </p>
  );
}
