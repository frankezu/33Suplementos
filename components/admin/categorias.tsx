"use client";

import { Check, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, startTransition, useState, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { FilaGuardar } from "@/components/admin/barra-guardar";
import {
  BOTON_CANCELAR,
  BOTON_GUARDAR,
  BOTON_SECUNDARIO,
  TARJETA,
  TITULO_BLOQUE,
} from "@/components/admin/clases";
import { Avisos, EntrarEnOtraPestana, useEnfocar } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { CLASES_CAMPO_SUELTO, describirCampo } from "@/components/ui/campo";
import { Label } from "@/components/ui/label";
import type { Resultado } from "@/lib/admin/accion";
import {
  avisoVisible,
  categoriasCambiadas,
  categoriasEnForm,
  porCategoria,
  sinError,
  type CategoriaEnForm,
  type Errores,
  type EscritoEnCategorias,
} from "@/lib/admin/formulario";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import type { CategoriaAdmin } from "@/lib/admin/tienda";
import {
  camposConError,
  CATEGORIA_REPETIDA,
  categoriasSchema,
  REVISA_LOS_DATOS,
  SIN_CAMBIOS,
} from "@/lib/admin/validaciones";
import { cn } from "@/lib/utils";

const NUEVA: CategoriaEnForm = { id: null, nombre: "", orden: "", gramosScoop: "" };

const CAMPO = cn(CLASES_CAMPO_SUELTO, "disabled:opacity-50");

type CategoriasProps = {
  categorias: CategoriaAdmin[];
  guardar: (entrada: unknown) => Promise<Resultado>;
};

export function Categorias({ categorias, guardar }: CategoriasProps) {
  const router = useRouter();
  // Solo lo que se tocó: lo demás sale siempre de la base.
  const [escrito, setEscrito] = useState<EscritoEnCategorias>({});
  /** La que se está agregando: de a una. */
  const [nueva, setNueva] = useState<CategoriaEnForm | null>(null);
  /** Se eliminó la nueva: el foco vuelve a "Agregar categoría". */
  const [eliminada, setEliminada] = useState(false);
  /** Los ids de un guardado que falló: no se sabe cuáles se escribieron. */
  const [sinConfirmar, setSinConfirmar] = useState<(number | null)[]>([]);
  /** Un mensaje por campo, con el id de la categoría: `9.orden`, `nueva.nombre`. */
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState<string | null>(null);
  /** Lo que se le dice al lector de pantalla cuando salió bien, o que no había cambios. */
  const [dicho, setDicho] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();
  const { formulario, resultado, botonGuardar, enfocar } = useEnfocar(guardando);

  const cambiadas = categoriasCambiadas(categorias, escrito, sinConfirmar);
  const aviso = avisoVisible(error, errores);

  function rechazar(mensaje: string, campos?: Errores) {
    setDicho(null);
    setError(mensaje);
    setErrores(campos ?? {});
    enfocar(campos ? "error" : "resultado");
  }

  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando) return;
    const enviadas = nueva ? [...cambiadas, nueva] : cambiadas;
    if (enviadas.length === 0) {
      setError(null);
      return setDicho(SIN_CAMBIOS);
    }
    const validado = categoriasSchema.safeParse(enviadas);
    if (!validado.success) {
      return rechazar(REVISA_LOS_DATOS, porCategoria(camposConError(validado.error), enviadas));
    }
    iniciar(async () => {
      const respuesta = await llamar(() => guardar(enviadas));
      // En la misma transición que la página al día: hasta que llega sigue lo escrito, y nunca se ve
      // lo de antes ni la nueva dos veces.
      startTransition(() => {
        if (!respuesta.ok) {
          const { campos } = respuesta;
          if (campos) return rechazar(respuesta.error, porCategoria(campos, enviadas));
          setSinConfirmar(enviadas.map(({ id }) => id));
          if (respuesta.error !== CATEGORIA_REPETIDA) return rechazar(respuesta.error);
          // Puede ser la misma, si se creó y se perdió la respuesta: así aparece en la tabla.
          router.refresh();
          return rechazar(REVISA_LOS_DATOS, { "nueva.nombre": CATEGORIA_REPETIDA });
        }
        setSinConfirmar([]);
        setEscrito({});
        setNueva(null);
        setError(null);
        setErrores({});
        setDicho(
          nueva
            ? `Guardado. Agregamos ${validado.data.at(-1)?.nombre}.`
            : "Guardado. Ya se ve en la tienda.",
        );
        enfocar("barra");
      });
    });
  }

  /** Las columnas ya dicen qué es cada campo: el nombre completo es para el lector de pantalla. */
  const campo = (fila: CategoriaEnForm, nombre: "orden" | "gramosScoop", etiqueta: string) => {
    const ruta = `${fila.id ?? "nueva"}.${nombre}`;
    return (
      <input
        id={idDe(ruta)}
        type="text"
        inputMode={nombre === "orden" ? "numeric" : "decimal"}
        autoComplete="off"
        aria-label={`${etiqueta} de ${fila.id === null ? "la categoría nueva" : fila.nombre}`}
        value={fila[nombre]}
        onChange={(e) => {
          const cambio = { [nombre]: e.target.value };
          if (fila.id === null) setNueva({ ...fila, ...cambio });
          else setEscrito({ ...escrito, [fila.id]: { ...escrito[fila.id], ...cambio } });
          corregir(ruta);
        }}
        className={cn(CAMPO, "px-3")}
        {...describirCampo({ id: idDe(ruta), error: errores[ruta] })}
      />
    );
  };

  function corregir(ruta: string) {
    setDicho(null);
    setErrores((antes) => sinError(antes, ruta));
  }

  const numeros = (fila: CategoriaEnForm) => (
    <>
      <td className="py-1 pl-2">{campo(fila, "orden", "Orden")}</td>
      <td className="py-1 pl-2">{campo(fila, "gramosScoop", "Gramos por scoop")}</td>
    </>
  );

  return (
    <form
      ref={formulario}
      method="post"
      onSubmit={revisar}
      noValidate
      aria-labelledby="categorias"
    >
      <fieldset disabled={guardando} className="flex min-w-0 flex-col gap-4">
        <div className={cn(TARJETA, "gap-3")}>
          <h2 id="categorias" className={TITULO_BLOQUE}>
            Categorías
          </h2>
          <p id="categorias-ayuda" className="text-sm text-texto-suave">
            Se ven en la tienda cuando tienen productos. El nombre no se puede cambiar después de
            guardar. En Orden, 1 va primero y vacío, al final. Sin gramos, no se muestra el precio
            por scoop.
          </p>
          <table
            aria-labelledby="categorias"
            aria-describedby="categorias-ayuda"
            className="w-full table-fixed text-left"
          >
            <thead className="align-bottom text-sm text-texto-suave">
              <tr>
                <th scope="col" className="pb-1 font-medium">
                  Categoría
                </th>
                <th scope="col" className="w-18 pb-1 pl-2 font-medium sm:w-28">
                  Orden
                </th>
                <th scope="col" className="w-20 pb-1 pl-2 font-medium sm:w-40">
                  Gramos por scoop
                </th>
              </tr>
            </thead>
            <tbody>
              {categoriasEnForm(categorias, escrito).map((fila) => (
                <Fragment key={fila.id}>
                  <tr>
                    <th scope="row" className="py-1 font-medium wrap-anywhere">
                      {fila.nombre}
                    </th>
                    {numeros(fila)}
                  </tr>
                  <ErroresDeFila
                    rutas={[`${fila.id}.orden`, `${fila.id}.gramosScoop`]}
                    errores={errores}
                  />
                </Fragment>
              ))}
              {nueva && (
                <>
                  <tr>
                    <td colSpan={3} className="py-1">
                      <div className="flex items-center gap-3">
                        <Label htmlFor={idDe("nueva.nombre")} className="shrink-0">
                          Nombre
                        </Label>
                        <input
                          id={idDe("nueva.nombre")}
                          type="text"
                          autoComplete="off"
                          autoFocus
                          value={nueva.nombre}
                          onChange={(e) => {
                            setNueva({ ...nueva, nombre: e.target.value });
                            corregir("nueva.nombre");
                          }}
                          className={CAMPO}
                          {...describirCampo({
                            id: idDe("nueva.nombre"),
                            error: errores["nueva.nombre"],
                          })}
                        />
                      </div>
                    </td>
                  </tr>
                  <ErroresDeFila rutas={["nueva.nombre"]} errores={errores} />
                  <tr>
                    <td className="py-1">
                      <button
                        type="button"
                        onClick={(evento) => {
                          // Al irse la fila, lo de abajo sube hasta el dedo.
                          frenarDobleToque(evento);
                          setNueva(null);
                          setEliminada(true);
                          setDicho(null);
                          setErrores(
                            Object.fromEntries(
                              Object.entries(errores).filter(([ruta]) => !ruta.startsWith("nueva.")),
                            ),
                          );
                        }}
                        className={cn(BOTON_CANCELAR, "-ml-2")}
                      >
                        <Trash2 aria-hidden className="max-[359px]:hidden" />
                        Eliminar
                      </button>
                    </td>
                    {numeros(nueva)}
                  </tr>
                  <ErroresDeFila rutas={["nueva.orden", "nueva.gramosScoop"]} errores={errores} />
                </>
              )}
            </tbody>
          </table>
          {!nueva && (
            <button
              type="button"
              autoFocus={eliminada}
              onClick={(evento) => {
                // La fila nueva aparece donde estaba este botón.
                frenarDobleToque(evento);
                setNueva(NUEVA);
                setEliminada(false);
                setDicho(null);
              }}
              className={BOTON_SECUNDARIO}
            >
              <Plus aria-hidden className="text-texto-suave" />
              Agregar categoría
            </button>
          )}
        </div>

        <Avisos destino={resultado} hay={!!aviso} esperando={guardando}>
          {(seVen) => (
            <>
              <Aviso>{seVen && aviso}</Aviso>
              {/* A la vista va al lado del botón: así guardar no corre nada. */}
              <p role="status" className="sr-only">
                {seVen && dicho}
              </p>
              {seVen && error === SIN_SESION && <EntrarEnOtraPestana />}
            </>
          )}
        </Avisos>
        <FilaGuardar
          // Una fila nueva sin nada escrito todavía no es un cambio.
          sinGuardar={
            cambiadas.length > 0 ||
            (nueva !== null && [nueva.nombre, nueva.orden, nueva.gramosScoop].some(Boolean))
          }
          guardado={dicho !== null && dicho !== SIN_CAMBIOS && !guardando}
          nota={dicho === SIN_CAMBIOS ? dicho : null}
        >
          <button
            ref={botonGuardar}
            type="submit"
            onClick={frenarDobleToque}
            className={BOTON_GUARDAR}
          >
            <Check aria-hidden strokeWidth={2.5} />
            {guardando ? "Guardando…" : "Guardar categorías"}
          </button>
        </FilaGuardar>
      </fieldset>
    </form>
  );
}

const idDe = (ruta: string) => `categoria-${ruta.replace(".", "-")}`;

/** Debajo de su fila y de todo el ancho: en la columna de un número no entra. */
function ErroresDeFila({ rutas, errores }: { rutas: string[]; errores: Errores }) {
  const conError = rutas.filter((ruta) => errores[ruta]);
  if (conError.length === 0) return null;
  return (
    <tr>
      <td colSpan={3} className="pb-2 text-sm text-destructive">
        {conError.map((ruta) => (
          <p key={ruta} id={`${idDe(ruta)}-error`}>
            {errores[ruta]}
          </p>
        ))}
      </td>
    </tr>
  );
}
