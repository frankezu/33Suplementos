"use client";

import { Check, ExternalLink, Package, Plus, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BOTON_CANCELAR, BOTON_GUARDAR, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { EntrarEnOtraPestana, Pregunta, useEnfocar } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { Casilla, Opcion } from "@/components/admin/opcion";
import { SubirFoto, type SubirFotoAccion } from "@/components/admin/subir-foto";
import { TituloBloque } from "@/components/admin/titulo-bloque";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Campo, CLASES_CAMPO_SUELTO, describirCampo, MarcoCampo } from "@/components/ui/campo";
import type { Resultado } from "@/lib/admin/accion";
import { borrarBorrador, guardarBorrador, leerBorrador } from "@/lib/admin/borrador";
import {
  aValores,
  avisoDeFotos,
  avisoVisible,
  CAMPOS_OPCION,
  fallosTrasGuardar,
  opcionNueva,
  porClave,
  siguienteNueva,
  sinCampo,
  sinError,
  type Errores,
  type OpcionEnForm,
  type Valores,
} from "@/lib/admin/formulario";
import type { ProductoConVersion } from "@/lib/admin/productos";
import { SIN_SESION } from "@/lib/admin/sin-sesion";
import {
  camposConError,
  GUARDADO_SIN_LEER,
  MAXIMO_OPCIONES,
  preguntasDePrecio,
  PRODUCTO_REPETIDO,
  productoSchema,
  REVISA_LOS_DATOS,
} from "@/lib/admin/validaciones";
import { cn } from "@/lib/utils";

type FormularioProductoProps = {
  /** Null: se está creando. */
  producto: ProductoConVersion | null;
  marcas: string[];
  categorias: { id: number; nombre: string }[];
  guardar: (entrada: unknown) => Promise<Resultado<ProductoConVersion>>;
  subir: SubirFotoAccion;
};

// Al crear se pasa a la dirección del producto, que arma el formulario de nuevo: esto es lo que
// hace que se sigan viendo el aviso de guardado y los errores de las fotos.
let recienCreado: { id: number; fallos: Errores } | null = null;

const sinCambios = () => () => {};

export function FormularioProducto({
  producto,
  marcas,
  categorias,
  guardar,
  subir,
}: FormularioProductoProps) {
  const router = useRouter();
  // Lo último que se sabe que está en la base.
  const [base, setBase] = useState(producto);
  const [valores, setValores] = useState(() => aValores(producto));
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState<string | null>(null);
  const [preguntas, setPreguntas] = useState<string[]>([]);
  const [creado] = useState(() => (recienCreado?.id === producto?.id ? recienCreado : null));
  const [guardado, setGuardado] = useState(creado !== null);
  /** Las fotos que no se subieron, por la ruta de su campo. */
  const [fallos, setFallos] = useState<Errores>(creado?.fallos ?? {});
  const [guardando, iniciar] = useTransition();
  /** Cuántas fotos se están subiendo: con alguna, guardar dejaría la anterior. */
  const [subidas, setSubidas] = useState(0);
  /** Se escribió algo que todavía no se guardó. */
  const [tocado, setTocado] = useState(false);
  /** Lo que se ve viene de un borrador. */
  const [recuperado, setRecuperado] = useState(false);
  const [descartes, setDescartes] = useState(0);
  /** El número de la próxima opción nueva: ninguna clave se vuelve a usar. */
  const [siguiente, setSiguiente] = useState(1);
  const { formulario, resultado, botonGuardar, enfocar } = useEnfocar(
    guardando,
    guardado ? "resultado" : null,
  );

  useEffect(() => {
    if (creado) recienCreado = null;
  }, [creado]);

  // El servidor no sabe qué hay en el navegador: el borrador se busca una vez que cargó la página.
  const enNavegador = useSyncExternalStore(sinCambios, () => true, () => false);
  const [buscado, setBuscado] = useState(false);
  if (enNavegador && !buscado) {
    setBuscado(true);
    const borrador = leerBorrador(producto);
    if (borrador) {
      setValores(borrador);
      setSiguiente(siguienteNueva(borrador.opciones));
      setRecuperado(true);
    }
  }

  // Ya está en la base, y desde acá no se puede seguir: no hay nada que recuperar.
  const sinLeer = error === GUARDADO_SIN_LEER;
  useEffect(() => {
    if (tocado && !sinLeer) guardarBorrador(base, valores);
  }, [tocado, sinLeer, base, valores]);

  function descartar() {
    borrarBorrador(base?.id ?? null);
    setValores(aValores(base));
    setTocado(false);
    setRecuperado(false);
    setErrores({});
    setError(null);
    setPreguntas([]);
    setGuardado(false);
    setFallos({});
    // Arma los campos de nuevo: los de las fotos recuerdan lo último que pasó.
    setDescartes((antes) => antes + 1);
    // El botón desaparece: el foco no puede quedar en la nada.
    formulario.current?.focus({ preventScroll: true });
  }

  /** Lo que se toque deja viejos el aviso y la pregunta. */
  function cambiar(cambios: (antes: Valores) => Valores, corregidos: string[]) {
    setValores(cambios);
    setTocado(true);
    setGuardado(false);
    setPreguntas([]);
    setErrores((antes) =>
      Object.fromEntries(Object.entries(antes).filter(([ruta]) => !corregidos.includes(ruta))),
    );
  }

  const cambiarProducto = (datos: Partial<Valores>) =>
    cambiar((antes) => ({ ...antes, ...datos }), Object.keys(datos));

  const cambiarOpcion = (clave: string, datos: Partial<OpcionEnForm>) =>
    cambiar(
      (antes) => ({
        ...antes,
        opciones: antes.opciones.map((o) => (o.clave === clave ? { ...o, ...datos } : o)),
      }),
      Object.keys(datos).map((campo) => `opciones.${clave}.${campo}`),
    );

  const alFallar = (ruta: string) => (mensaje: string | null) =>
    setFallos((antes) => (mensaje === null ? sinError(antes, ruta) : { ...antes, [ruta]: mensaje }));

  function alSubir(subiendo: boolean) {
    setSubidas((antes) => antes + (subiendo ? 1 : -1));
    // La pregunta por el precio guardaría sin la foto nueva.
    if (subiendo) setPreguntas([]);
  }

  function rechazar(mensaje: string, campos?: Errores) {
    setError(mensaje);
    setErrores(porClave(campos ?? {}, valores.opciones));
    enfocar(campos ? "error" : "resultado");
  }

  function enviar() {
    setError(null);
    setErrores({});
    setPreguntas([]);
    setGuardado(false);
    iniciar(async () => {
      const version = base?.version ?? null;
      const respuesta = await llamar(() => guardar({ ...valores, version }));
      // Repetido puede ser el mismo, si la respuesta anterior se cortó. Si se sigue escribiendo, el
      // borrador se guarda otra vez.
      if (respuesta.ok || [GUARDADO_SIN_LEER, PRODUCTO_REPETIDO].includes(respuesta.error)) {
        borrarBorrador(base?.id ?? null);
      }
      if (!respuesta.ok) return rechazar(respuesta.error, respuesta.campos);
      const { datos } = respuesta;
      const nuevos = aValores(datos);
      const siguen = fallosTrasGuardar(fallos, valores.opciones, nuevos.opciones);
      setBase(datos);
      setValores(nuevos);
      setFallos(siguen);
      setTocado(false);
      setRecuperado(false);
      setGuardado(true);
      enfocar("resultado");
      if (base) return;
      recienCreado = { id: datos.id, fallos: siguen };
      router.replace(`/admin/productos/${datos.id}`, { scroll: false });
    });
  }

  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando || subidas > 0 || sinLeer) return;
    const validado = productoSchema.safeParse(valores);
    if (!validado.success) {
      setGuardado(false);
      return rechazar(REVISA_LOS_DATOS, camposConError(validado.error));
    }
    const raros = preguntasDePrecio(base?.opciones ?? [], validado.data.opciones);
    if (raros.length === 0) return enviar();
    setError(null);
    setErrores({});
    setGuardado(false);
    setPreguntas(raros);
  }

  const seVe = !!base?.activo && base.opciones.some((opcion) => opcion.activo);
  const sueltos = sinCampo(errores, valores.opciones);
  const errorCategoria = errores.categoriaId;
  const aviso = avisoVisible(error, errores);

  return (
    // method="post": si se envía antes de que cargue la página, nada queda en la dirección.
    <form
      ref={formulario}
      method="post"
      onSubmit={revisar}
      noValidate
      tabIndex={-1}
      className="outline-none"
    >
      <fieldset key={descartes} disabled={guardando} className="flex min-w-0 flex-col gap-4">
        {/* El aviso está siempre en la página, para que el lector de pantalla lo anuncie. */}
        <div className={recuperado ? "flex flex-col gap-2" : "contents"}>
          <Aviso tipo="ojo">{recuperado && "Tenés cambios sin guardar."}</Aviso>
          {recuperado && (
            <button
              type="button"
              disabled={subidas > 0}
              onClick={(evento) => {
                // Al irse el aviso, lo de abajo sube hasta el dedo.
                frenarDobleToque(evento);
                descartar();
              }}
              className={BOTON_CANCELAR}
            >
              <Undo2 aria-hidden />
              Descartar
            </button>
          )}
        </div>
        <section aria-label="Producto" className="flex flex-col gap-4 bg-estante p-4 shadow-panel">
          <TituloBloque Icono={Package} color="bg-accion text-texto">
            Producto
          </TituloBloque>
          <SubirFoto
            id="imagen"
            foto={valores.imagen}
            nombre={valores.nombre}
            marca={valores.marca}
            de={valores.nombre.trim() || "el producto"}
            error={errores.imagen}
            fallo={fallos.imagen}
            sinGuardar={valores.imagen !== (base?.imagen ?? null)}
            onCambiar={(imagen) => cambiarProducto({ imagen })}
            onFallo={alFallar("imagen")}
            onSubiendo={alSubir}
            subir={subir}
          />
          <Campo
            id="marca"
            etiqueta="Marca"
            list="marcas"
            autoComplete="off"
            value={valores.marca}
            onChange={(e) => cambiarProducto({ marca: e.target.value })}
            error={errores.marca}
          />
          <datalist id="marcas">
            {marcas.map((marca) => (
              <option key={marca} value={marca} />
            ))}
          </datalist>
          <Campo
            id="submarca"
            etiqueta="Línea"
            ayuda="Por ejemplo, Platinum. Puede quedar vacía."
            autoComplete="off"
            value={valores.submarca}
            onChange={(e) => cambiarProducto({ submarca: e.target.value })}
            error={errores.submarca}
          />
          <Campo
            id="nombre"
            etiqueta="Nombre"
            autoComplete="off"
            value={valores.nombre}
            onChange={(e) => cambiarProducto({ nombre: e.target.value })}
            error={errores.nombre}
          />
          <MarcoCampo id="categoriaId" etiqueta="Categoría" error={errorCategoria}>
            <select
              id="categoriaId"
              autoComplete="off"
              value={valores.categoriaId}
              onChange={(e) => cambiarProducto({ categoriaId: e.target.value })}
              className={cn(CLASES_CAMPO_SUELTO, "scheme-dark")}
              {...describirCampo({ id: "categoriaId", error: errorCategoria })}
            >
              <option value="">Elegí una categoría</option>
              {categorias.map(({ id, nombre }) => (
                <option key={id} value={id}>
                  {nombre}
                </option>
              ))}
            </select>
          </MarcoCampo>
          <MarcoCampo id="descripcion" etiqueta="Descripción" error={errores.descripcion}>
            <textarea
              id="descripcion"
              rows={4}
              autoComplete="off"
              value={valores.descripcion}
              onChange={(e) => cambiarProducto({ descripcion: e.target.value })}
              className={cn(CLASES_CAMPO_SUELTO, "h-auto py-3")}
              {...describirCampo({ id: "descripcion", error: errores.descripcion })}
            />
          </MarcoCampo>
          <Campo
            id="gramosScoop"
            etiqueta="Gramos por scoop"
            ayuda="Solo si el envase dice otra medida que la de la categoría."
            inputMode="decimal"
            autoComplete="off"
            value={valores.gramosScoop}
            onChange={(e) => cambiarProducto({ gramosScoop: e.target.value })}
            error={errores.gramosScoop}
          />
          <Casilla
            marcada={valores.activo}
            onCambiar={(activo) => cambiarProducto({ activo })}
          />
        </section>

        {valores.opciones.map((opcion, i) => (
          <Opcion
            key={opcion.clave}
            opcion={opcion}
            numero={i + 1}
            errores={Object.fromEntries(
              CAMPOS_OPCION.map((campo) => [campo, errores[`opciones.${opcion.clave}.${campo}`]]),
            )}
            foto={
              <SubirFoto
                id={`${opcion.clave}-imagen`}
                foto={opcion.imagen}
                respaldo={valores.imagen}
                nombre={valores.nombre}
                marca={valores.marca}
                de={
                  [opcion.sabor.trim(), opcion.tamano.trim()].filter(Boolean).join(" · ") ||
                  `la opción ${i + 1}`
                }
                ayuda="Solo si es distinta de la del producto."
                error={errores[`opciones.${opcion.clave}.imagen`]}
                fallo={fallos[`opciones.${opcion.clave}.imagen`]}
                sinGuardar={
                  opcion.imagen !==
                  (base?.opciones.find((o) => o.id === opcion.id)?.imagen ?? null)
                }
                onCambiar={(imagen) => cambiarOpcion(opcion.clave, { imagen })}
                onFallo={alFallar(`opciones.${opcion.clave}.imagen`)}
                onSubiendo={alSubir}
                subir={subir}
              />
            }
            onCambiar={(datos) => cambiarOpcion(opcion.clave, datos)}
            onSacar={
              opcion.id === null
                ? () =>
                    cambiar(
                      (antes) => ({
                        ...antes,
                        opciones: antes.opciones.filter((o) => o.clave !== opcion.clave),
                      }),
                      // Sus errores se van con ella.
                      Object.keys(errores).filter((r) => r.startsWith(`opciones.${opcion.clave}.`)),
                    )
                : undefined
            }
          />
        ))}

        {valores.opciones.length < MAXIMO_OPCIONES && (
          <button
            type="button"
            onClick={(evento) => {
              // La opción nueva aparece donde estaba este botón.
              frenarDobleToque(evento);
              const clave = `n${siguiente}`;
              setSiguiente(siguiente + 1);
              cambiar(
                (antes) => ({
                  ...antes,
                  opciones: [...antes.opciones, opcionNueva(clave, antes.opciones.at(-1))],
                }),
                ["opciones"],
              );
            }}
            className={BOTON_SECUNDARIO}
          >
            <Plus aria-hidden className="text-texto-suave" />
            Agregar opción
          </button>
        )}

        {/* Sin nada que decir no ocupa lugar, pero los avisos siguen en la página. */}
        <div
          ref={resultado}
          tabIndex={-1}
          className={aviso || guardado ? "flex flex-col gap-2 outline-none" : "contents"}
        >
          <Aviso>{aviso}</Aviso>
          {sueltos.map((mensaje) => (
            <Aviso key={mensaje}>{mensaje}</Aviso>
          ))}
          <Aviso tipo={avisoDeFotos(fallos) ? "ojo" : "bien"}>
            {guardado &&
              [
                seVe ? "Guardado. Ya se ve en la tienda." : "Guardado. Está oculto.",
                avisoDeFotos(fallos),
              ]
                .filter(Boolean)
                .join(" ")}
          </Aviso>
          {guardado && seVe && (
            <a
              href={`/productos/${base.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={BOTON_SECUNDARIO}
            >
              <ExternalLink aria-hidden className="text-texto-suave" />
              Ver en la tienda
            </a>
          )}
          {error === SIN_SESION && <EntrarEnOtraPestana />}
          {sinLeer && (
            <Link href="/admin/productos" className={BOTON_SECUNDARIO}>
              Volver a la lista
            </Link>
          )}
        </div>

        {preguntas.length > 0 ? (
          <Pregunta
            onConfirmar={enviar}
            onCorregir={() => {
              enfocar("guardar");
              setPreguntas([]);
            }}
          >
            {preguntas.length === 1 ? (
              <p>¿Confirmás el cambio? {preguntas[0]}</p>
            ) : (
              <>
                <p>¿Confirmás estos cambios?</p>
                {preguntas.map((pregunta, i) => (
                  <p key={i}>{pregunta}</p>
                ))}
              </>
            )}
          </Pregunta>
        ) : (
          !sinLeer && (
            <button
              ref={botonGuardar}
              type="submit"
              disabled={subidas > 0}
              // Puede aparecer la pregunta, con "Sí, guardar" bajo el dedo.
              onClick={frenarDobleToque}
              className={BOTON_GUARDAR}
            >
              <Check aria-hidden strokeWidth={2.5} />
              {subidas > 0 ? "Subiendo la foto…" : guardando ? "Guardando…" : "Guardar"}
            </button>
          )
        )}
      </fieldset>
    </form>
  );
}
