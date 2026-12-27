"use client";

import { Check, LayoutGrid, Plus, Tag } from "lucide-react";
import { useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { EntrarEnOtraPestana, useEnfocar } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { TituloBloque } from "@/components/admin/titulo-bloque";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Campo } from "@/components/ui/campo";
import type { Resultado } from "@/lib/admin/accion";
import { avisoVisible, sinError } from "@/lib/admin/formulario";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import type { CategoriaAdmin } from "@/lib/admin/tienda";
import { camposConError, categoriaSchema, REVISA_LOS_DATOS } from "@/lib/admin/validaciones";

type Guardar = (entrada: unknown) => Promise<Resultado>;

export function Categorias({
  categorias,
  guardar,
}: {
  categorias: CategoriaAdmin[];
  guardar: Guardar;
}) {
  return (
    <section aria-labelledby="categorias" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2
          id="categorias"
          className="flex items-center gap-2 font-titulo text-2xl font-bold"
        >
          <LayoutGrid aria-hidden className="size-6 text-texto-suave" />
          Categorías
        </h2>
        <p className="text-texto-suave">Una categoría aparece en la tienda cuando tiene productos.</p>
      </div>
      {categorias.map((categoria) => (
        <FormularioCategoria key={categoria.id} categoria={categoria} guardar={guardar} />
      ))}
      <FormularioCategoria categoria={null} guardar={guardar} />
    </section>
  );
}

const escribir = (numero: number | null) => numero?.toString().replace(".", ",") ?? "";

/** Null: la que se está por agregar. Cada una guarda por separado. */
function FormularioCategoria({
  categoria,
  guardar,
}: {
  categoria: CategoriaAdmin | null;
  guardar: Guardar;
}) {
  const inicial = {
    nombre: "",
    orden: escribir(categoria?.orden ?? null),
    gramosScoop: escribir(categoria?.gramosScoop ?? null),
  };
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();
  const { formulario, resultado, enfocar } = useEnfocar(guardando);

  const id = categoria?.id ?? null;
  const titulo = categoria?.nombre ?? "Nueva categoría";
  const prefijo = `categoria-${id ?? "nueva"}`;

  function rechazar(mensaje: string, campos?: Record<string, string>) {
    setError(mensaje);
    setErrores(campos ?? {});
    enfocar(campos ? "error" : "resultado");
  }

  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando) return;
    setError(null);
    setErrores({});
    setAviso(null);
    const entrada = { id, ...valores };
    const validado = categoriaSchema.safeParse(entrada);
    if (!validado.success) return rechazar(REVISA_LOS_DATOS, camposConError(validado.error));
    iniciar(async () => {
      const respuesta = await llamar(() => guardar(entrada));
      if (!respuesta.ok) return rechazar(respuesta.error, respuesta.campos);
      const { nombre, orden, gramosScoop } = validado.data;
      // La agregada ya aparece en la lista: este formulario queda para la próxima.
      setValores(
        categoria
          ? { nombre: "", orden: escribir(orden), gramosScoop: escribir(gramosScoop) }
          : inicial,
      );
      setAviso(categoria ? "Guardado." : `Guardado. Agregamos ${nombre}.`);
      enfocar("resultado");
    });
  }

  const campo = (
    nombre: keyof typeof valores,
    etiqueta: string,
    props: { inputMode?: "numeric" | "decimal"; ayuda?: string } = {},
  ) => (
    <Campo
      id={`${prefijo}-${nombre}`}
      etiqueta={
        categoria ? (
          <>
            {etiqueta}
            <span className="sr-only"> de {categoria.nombre}</span>
          </>
        ) : (
          etiqueta
        )
      }
      autoComplete="off"
      value={valores[nombre]}
      onChange={(e) => {
        const { value } = e.target;
        setValores((antes) => ({ ...antes, [nombre]: value }));
        setAviso(null);
        setErrores((antes) => sinError(antes, nombre));
      }}
      error={errores[nombre]}
      {...props}
    />
  );

  const visible = avisoVisible(error, errores);

  return (
    <form ref={formulario} method="post" onSubmit={revisar} noValidate aria-label={titulo}>
      <fieldset
        disabled={guardando}
        className="flex min-w-0 flex-col gap-4 bg-estante p-4 shadow-panel"
      >
        <TituloBloque
          como="h3"
          Icono={categoria ? Tag : Plus}
          color={categoria ? "bg-panel text-texto-suave" : "bg-accion text-texto"}
        >
          {titulo}
        </TituloBloque>
        {!categoria && campo("nombre", "Nombre")}
        {campo("orden", "Orden", { inputMode: "numeric", ayuda: "1 va primero. Vacío, al final." })}
        {campo("gramosScoop", "Gramos por scoop", {
          inputMode: "decimal",
          ayuda: "Vacío: no se muestra el precio por scoop.",
        })}
        <div
          ref={resultado}
          tabIndex={-1}
          className={visible || aviso ? "flex flex-col gap-2 outline-none" : "contents"}
        >
          <Aviso>{visible}</Aviso>
          <Aviso tipo="bien">{aviso}</Aviso>
          {error === SIN_SESION && <EntrarEnOtraPestana />}
        </div>
        <button
          type="submit"
          onClick={frenarDobleToque}
          className={categoria ? BOTON_SECUNDARIO : BOTON_PANEL}
        >
          {categoria ? (
            <Check aria-hidden strokeWidth={2.5} className="text-pagado" />
          ) : (
            <Plus aria-hidden />
          )}
          {guardando ? (
            "Guardando…"
          ) : categoria ? (
            <span>
              Guardar<span className="sr-only"> {categoria.nombre}</span>
            </span>
          ) : (
            "Agregar categoría"
          )}
        </button>
      </fieldset>
    </form>
  );
}
