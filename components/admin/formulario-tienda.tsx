"use client";

import { Banknote, Check, MapPin, MessageCircle, type LucideIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BOTON_GUARDAR } from "@/components/admin/clases";
import { EntrarEnOtraPestana, Pregunta, useEnfocar } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { TituloBloque } from "@/components/admin/titulo-bloque";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Campo } from "@/components/ui/campo";
import type { Resultado } from "@/lib/admin/accion";
import { avisoVisible, sinError, valoresDeTienda } from "@/lib/admin/formulario";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import {
  camposConError,
  preguntasDeTienda,
  REVISA_LOS_DATOS,
  tiendaSchema,
} from "@/lib/admin/validaciones";
import type { ConfigTienda } from "@/lib/config";

type Valores = ReturnType<typeof valoresDeTienda>;

type FormularioTiendaProps = {
  tienda: ConfigTienda;
  guardar: (entrada: unknown) => Promise<Resultado<ConfigTienda>>;
};

export function FormularioTienda({ tienda, guardar }: FormularioTiendaProps) {
  // Lo último que se sabe que está en la base: contra esto se ve qué se cambió acá.
  const [base, setBase] = useState(tienda);
  const [valores, setValores] = useState(() => valoresDeTienda(tienda));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [preguntas, setPreguntas] = useState<string[]>([]);
  const [guardado, setGuardado] = useState(false);
  const [guardando, iniciar] = useTransition();
  const { formulario, resultado, botonGuardar, enfocar } = useEnfocar(guardando);

  function rechazar(mensaje: string, campos?: Record<string, string>) {
    setError(mensaje);
    setErrores(campos ?? {});
    enfocar(campos ? "error" : "resultado");
  }

  function limpiar() {
    setError(null);
    setErrores({});
    setPreguntas([]);
    setGuardado(false);
  }

  function enviar() {
    limpiar();
    iniciar(async () => {
      const respuesta = await llamar(() => guardar({ ...valores, antes: base }));
      if (!respuesta.ok) return rechazar(respuesta.error, respuesta.campos);
      setBase(respuesta.datos);
      setValores(valoresDeTienda(respuesta.datos));
      setGuardado(true);
      enfocar("resultado");
    });
  }

  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando) return;
    const validado = tiendaSchema.safeParse(valores);
    if (!validado.success) {
      limpiar();
      return rechazar(REVISA_LOS_DATOS, camposConError(validado.error));
    }
    const porConfirmar = preguntasDeTienda(base, validado.data);
    if (porConfirmar.length === 0) return enviar();
    limpiar();
    setPreguntas(porConfirmar);
  }

  const campo = (
    nombre: keyof Valores,
    etiqueta: string,
    props: Partial<React.ComponentProps<typeof Campo>> = {},
  ) => (
    <Campo
      id={nombre}
      etiqueta={etiqueta}
      autoComplete="off"
      value={valores[nombre]}
      onChange={(e) => {
        const { value } = e.target;
        setValores((antes) => ({ ...antes, [nombre]: value }));
        // Lo que se toque deja viejos el aviso y la pregunta.
        setGuardado(false);
        setPreguntas([]);
        setErrores((antes) => sinError(antes, nombre));
      }}
      error={errores[nombre]}
      {...props}
    />
  );

  const bloque = (
    titulo: string,
    Icono: LucideIcon,
    color: string,
    campos: React.ReactNode,
  ) => (
    <section aria-label={titulo} className="flex flex-col gap-4 bg-estante p-4 shadow-panel">
      <TituloBloque Icono={Icono} color={color}>
        {titulo}
      </TituloBloque>
      {campos}
    </section>
  );

  const aviso = avisoVisible(error, errores);

  return (
    // method="post": si se envía antes de que cargue la página, nada queda en la dirección.
    <form ref={formulario} method="post" onSubmit={revisar} noValidate>
      <fieldset disabled={guardando} className="flex min-w-0 flex-col gap-4">
        {bloque(
          "Para transferir",
          Banknote,
          "bg-pagado text-fondo",
          <>
            {campo("descuentoTransferencia", "Descuento por transferencia (%)", {
              inputMode: "numeric",
              ayuda: "Con 0, la tienda no muestra el descuento.",
            })}
            {campo("alias", "Alias", { autoCapitalize: "none", spellCheck: false })}
            {campo("cvu", "CVU o CBU", { inputMode: "numeric" })}
            {campo("titular", "Titular")}
          </>,
        )}
        {bloque(
          "Retiro",
          MapPin,
          "bg-retirado text-texto",
          <>
            {campo("lugarRetiro", "Lugar")}
            {campo("direccionRetiro", "Dirección")}
            {campo("linkMapa", "Link de Google Maps", {
              inputMode: "url",
              autoCapitalize: "none",
              spellCheck: false,
              ayuda: "Puede quedar vacío.",
            })}
          </>,
        )}
        {bloque(
          "Contacto",
          MessageCircle,
          "bg-luz text-texto",
          <>
            {campo("whatsappTienda", "WhatsApp", { type: "tel", inputMode: "tel" })}
            {campo("instagram", "Instagram", {
              autoCapitalize: "none",
              spellCheck: false,
              ayuda: "Puede quedar vacío.",
            })}
            {campo("correoContacto", "Correo", {
              inputMode: "email",
              autoCapitalize: "none",
              spellCheck: false,
              ayuda: "Puede quedar vacío.",
            })}
          </>,
        )}

        {/* Sin nada que decir no ocupa lugar, pero los avisos siguen en la página. */}
        <div
          ref={resultado}
          tabIndex={-1}
          className={aviso || guardado ? "flex flex-col gap-2 outline-none" : "contents"}
        >
          <Aviso>{aviso}</Aviso>
          <Aviso tipo="bien">{guardado && "Guardado. Ya se ve en la tienda."}</Aviso>
          {error === SIN_SESION && <EntrarEnOtraPestana />}
        </div>

        {preguntas.length > 0 ? (
          <Pregunta
            onConfirmar={enviar}
            onCorregir={() => {
              enfocar("guardar");
              setPreguntas([]);
            }}
          >
            {preguntas.map((renglon, i) => (
              <p key={i}>{renglon}</p>
            ))}
          </Pregunta>
        ) : (
          <button
            ref={botonGuardar}
            type="submit"
            // Puede aparecer la pregunta, con "Sí, guardar" bajo el dedo.
            onClick={frenarDobleToque}
            className={BOTON_GUARDAR}
          >
            <Check aria-hidden strokeWidth={2.5} />
            {guardando ? "Guardando…" : "Guardar los datos de la tienda"}
          </button>
        )}
      </fieldset>
    </form>
  );
}
