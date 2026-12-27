"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BarraGuardar } from "@/components/admin/barra-guardar";
import { BOTON_GUARDAR, TARJETA, TITULO_BLOQUE } from "@/components/admin/clases";
import { Avisos, EntrarEnOtraPestana, Pregunta, useEnfocar } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Campo } from "@/components/ui/campo";
import type { Resultado } from "@/lib/admin/accion";
import {
  antesDeGuardar,
  avisoVisible,
  cambioLaTienda,
  sinError,
  sumarSinConfirmar,
  valoresDeTienda,
  type ValoresDeTienda,
} from "@/lib/admin/formulario";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import {
  camposConError,
  preguntasDeTienda,
  REVISA_LOS_DATOS,
  tiendaSchema,
} from "@/lib/admin/validaciones";
import type { ConfigTienda } from "@/lib/config";

type FormularioTiendaProps = {
  tienda: ConfigTienda;
  guardar: (entrada: unknown) => Promise<Resultado<ConfigTienda>>;
};

export function FormularioTienda({ tienda, guardar }: FormularioTiendaProps) {
  // Lo último que se sabe que está en la base: contra esto se ve qué se cambió acá.
  const [base, setBase] = useState(tienda);
  const [valores, setValores] = useState(() => valoresDeTienda(tienda));
  /** Lo que se envió en un guardado que falló: no se sabe si se escribió. */
  const [sinConfirmar, setSinConfirmar] = useState<Partial<ConfigTienda>>({});
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [preguntas, setPreguntas] = useState<string[]>([]);
  const [guardado, setGuardado] = useState(false);
  const [guardando, iniciar] = useTransition();
  /** Falta la respuesta: `guardando` sigue un poco más, hasta que la página se pone al día. */
  const [esperando, setEsperando] = useState(false);
  const { formulario, resultado, botonGuardar, enfocar } = useEnfocar(guardando);

  function rechazar(mensaje: string, campos?: Record<string, string>) {
    setGuardado(false);
    setError(mensaje);
    setErrores(campos ?? {});
    enfocar(campos ? "error" : "resultado");
  }

  function enviar() {
    // Ya se revisó: tocar un campo saca la pregunta, así que no cambió desde entonces.
    const datos = tiendaSchema.parse(valores);
    setPreguntas([]);
    setEsperando(true);
    iniciar(async () => {
      const respuesta = await llamar(() =>
        guardar({ ...valores, antes: antesDeGuardar(base, sinConfirmar, datos) }),
      );
      setEsperando(false);
      if (!respuesta.ok) {
        // Con un dato mal o sin sesión, seguro que no se escribió nada.
        if (!respuesta.campos && respuesta.error !== SIN_SESION) {
          setSinConfirmar(sumarSinConfirmar(base, sinConfirmar, datos));
        }
        return rechazar(respuesta.error, respuesta.campos);
      }
      setSinConfirmar({});
      setBase(respuesta.datos);
      setValores(valoresDeTienda(respuesta.datos));
      setError(null);
      setErrores({});
      setGuardado(true);
      // Salió bien: lo dice la barra, y la página no se mueve.
      enfocar("barra");
    });
  }

  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando) return;
    const validado = tiendaSchema.safeParse(valores);
    if (!validado.success) return rechazar(REVISA_LOS_DATOS, camposConError(validado.error));
    const porConfirmar = preguntasDeTienda(base, validado.data);
    if (porConfirmar.length === 0) return enviar();
    setError(null);
    setErrores({});
    setGuardado(false);
    setPreguntas(porConfirmar);
  }

  const campo = (
    nombre: keyof ValoresDeTienda,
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

  const bloque = (titulo: string, campos: React.ReactNode) => (
    <section aria-label={titulo} className={TARJETA}>
      <h2 className={TITULO_BLOQUE}>{titulo}</h2>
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
          <>
            {campo("descuentoTransferencia", "Descuento por transferencia (%)", {
              inputMode: "numeric",
              ayuda: "Con 0, la tienda no muestra el descuento.",
              // Lo justo para tres números.
              className: "w-18",
            })}
            {campo("alias", "Alias", { autoCapitalize: "none", spellCheck: false })}
            {campo("cvu", "CVU o CBU", { inputMode: "numeric" })}
            {campo("titular", "Titular")}
          </>,
        )}
        {bloque(
          "Retiro",
          <>
            {campo("lugarRetiro", "Lugar")}
            {campo("direccionRetiro", "Dirección")}
            {campo("linkMapa", "Link de Google Maps (opcional)", {
              inputMode: "url",
              autoCapitalize: "none",
              spellCheck: false,
            })}
          </>,
        )}
        {bloque(
          "Contacto",
          <>
            {campo("whatsappTienda", "WhatsApp", { type: "tel", inputMode: "tel" })}
            {campo("instagram", "Instagram (opcional)", {
              autoCapitalize: "none",
              spellCheck: false,
            })}
            {campo("correoContacto", "Correo (opcional)", {
              inputMode: "email",
              autoCapitalize: "none",
              spellCheck: false,
            })}
          </>,
        )}

        <Avisos destino={resultado} hay={!!aviso} esperando={esperando}>
          {(seVen) => (
            <>
              <Aviso>{seVen && aviso}</Aviso>
              {/* A la vista, "Guardado" va solo en la barra: así guardar no corre nada. */}
              <p role="status" className="sr-only">
                {seVen && guardado && "Guardado. Ya se ve en la tienda."}
              </p>
              {seVen && error === SIN_SESION && <EntrarEnOtraPestana />}
            </>
          )}
        </Avisos>

        {preguntas.length > 0 ? (
          <Pregunta
            onConfirmar={enviar}
            onCorregir={() => {
              enfocar("barra");
              setPreguntas([]);
            }}
          >
            {preguntas.map((renglon, i) => (
              <p key={i}>{renglon}</p>
            ))}
          </Pregunta>
        ) : (
          <>
            {/* Tapa el borde de la barra cuando queda apoyada en su lugar, en el medio de la página:
                ahí ya no pasa por encima de nada. No ocupa lugar. */}
            <div aria-hidden className="relative z-10 -mx-4 -mb-[17px] h-px bg-fondo" />
            <BarraGuardar
              // Deshacer algo que quedó sin confirmar también hay que guardarlo.
              sinGuardar={cambioLaTienda(base, valores) || Object.keys(sinConfirmar).length > 0}
              guardado={guardado && !esperando}
            >
              <button
                ref={botonGuardar}
                type="submit"
                // Puede aparecer la pregunta, con "Sí, guardar" bajo el dedo.
                onClick={frenarDobleToque}
                className={BOTON_GUARDAR}
              >
                <Check aria-hidden strokeWidth={2.5} />
                {esperando ? "Guardando…" : "Guardar datos"}
              </button>
            </BarraGuardar>
          </>
        )}
      </fieldset>
    </form>
  );
}
