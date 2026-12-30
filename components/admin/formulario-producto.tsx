"use client";

import { Check, ExternalLink, Plus, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { Aviso } from "@/components/admin/aviso";
import { BarraGuardar } from "@/components/admin/barra-guardar";
import {
  BOTON_CANCELAR,
  BOTON_GUARDAR,
  BOTON_SECUNDARIO,
  TARJETA,
  TITULO_BLOQUE,
} from "@/components/admin/clases";
import { Avisos, EntrarEnOtraPestana, Pregunta, useEnfocar } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import type { SubirFotoAccion } from "@/components/admin/mandar-foto";
import { MasFotos } from "@/components/admin/mas-fotos";
import { Casilla, Opcion } from "@/components/admin/opcion";
import { SubirFoto } from "@/components/admin/subir-foto";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Campo, CLASES_CAMPO_SUELTO, describirCampo, MarcoCampo } from "@/components/ui/campo";
import type { Resultado } from "@/lib/admin/accion";
import { borrarBorrador, guardarBorrador, hayCambios, leerBorrador } from "@/lib/admin/borrador";
import {
  adelantar,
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
  /** Falta la respuesta: `guardando` sigue un poco más, hasta que la página se pone al día. */
  const [esperando, setEsperando] = useState(false);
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
    creado && (avisoDeFotos(creado.fallos) ? "resultado" : "barra"),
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

  /** Sobre las que haya en ese momento: mientras una sube, otra se puede eliminar o mover. */
  const cambiarFotos = (cambio: (fotos: string[]) => string[]) =>
    cambiar((antes) => ({ ...antes, fotos: cambio(antes.fotos) }), ["fotos"]);

  const alFallar = (ruta: string) => (mensaje: string | null) =>
    setFallos((antes) => (mensaje === null ? sinError(antes, ruta) : { ...antes, [ruta]: mensaje }));

  function alSubir(subiendo: boolean) {
    setSubidas((antes) => antes + (subiendo ? 1 : -1));
    // La pregunta por el precio guardaría sin la foto nueva.
    if (subiendo) setPreguntas([]);
  }

  function rechazar(mensaje: string, campos?: Errores) {
    setGuardado(false);
    setError(mensaje);
    setErrores(porClave(campos ?? {}, valores.opciones));
    enfocar(campos ? "error" : "resultado");
  }

  function enviar() {
    setPreguntas([]);
    setEsperando(true);
    iniciar(async () => {
      const version = base?.version ?? null;
      const respuesta = await llamar(() => guardar({ ...valores, version }));
      setEsperando(false);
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
      setError(null);
      setErrores({});
      setTocado(false);
      setRecuperado(false);
      setGuardado(true);
      // Salió bien: lo dice la barra, y no hace falta ir hasta el aviso.
      enfocar(avisoDeFotos(siguen) ? "resultado" : "barra");
      if (base) return;
      recienCreado = { id: datos.id, fallos: siguen };
      router.replace(`/admin/productos/${datos.id}`, { scroll: false });
    });
  }

  function revisar(evento: React.FormEvent) {
    evento.preventDefault();
    if (guardando || subidas > 0 || sinLeer) return;
    const validado = productoSchema.safeParse(valores);
    if (!validado.success) return rechazar(REVISA_LOS_DATOS, camposConError(validado.error));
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
  // Con la pregunta abierta hay un solo botón que guarda.
  const hayBarra = preguntas.length === 0 && !sinLeer;

  const avisos = (seVen: boolean) => (
    <>
      <Aviso>{seVen && aviso}</Aviso>
      {seVen && sueltos.map((mensaje) => <Aviso key={mensaje}>{mensaje}</Aviso>)}
      <Aviso tipo={avisoDeFotos(fallos) ? "ojo" : "bien"}>
        {seVen &&
          guardado &&
          [
            seVe ? "Guardado. Ya se ve en la tienda." : "Guardado. Está oculto.",
            avisoDeFotos(fallos),
          ]
            .filter(Boolean)
            .join(" ")}
      </Aviso>
      {seVen && guardado && seVe && (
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
      {seVen && error === SIN_SESION && <EntrarEnOtraPestana />}
      {seVen && sinLeer && (
        <Link href="/admin/productos" className={BOTON_SECUNDARIO}>
          Volver a la lista
        </Link>
      )}
    </>
  );

  return (
    // method="post": si se envía antes de que cargue la página, nada queda en la dirección.
    <form
      ref={formulario}
      method="post"
      onSubmit={revisar}
      noValidate
      tabIndex={-1}
      // El marco del panel saca su margen de abajo, para que la barra llegue hasta el final.
      data-termina-en-barra={hayBarra || undefined}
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
        <section aria-label="Producto" className={TARJETA}>
          <h2 className={TITULO_BLOQUE}>Producto</h2>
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
          <MasFotos
            id="fotos"
            fotos={valores.fotos}
            nombre={valores.nombre}
            marca={valores.marca}
            error={errores.fotos}
            fallo={fallos.fotos}
            sinGuardar={valores.fotos.join() !== (base?.fotos ?? []).join()}
            onAgregar={(foto) => cambiarFotos((fotos) => [...fotos, foto])}
            onEliminar={(foto) => cambiarFotos((fotos) => fotos.filter((f) => f !== foto))}
            onAdelantar={(foto) => cambiarFotos((fotos) => adelantar(fotos, foto))}
            onFallo={alFallar("fotos")}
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
            etiqueta="Línea (opcional)"
            ayuda="Por ejemplo, Platinum."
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
              className={CLASES_CAMPO_SUELTO}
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
          <MarcoCampo id="descripcion" etiqueta="Descripción (opcional)" error={errores.descripcion}>
            <textarea
              id="descripcion"
              rows={4}
              autoComplete="off"
              value={valores.descripcion}
              onChange={(e) => cambiarProducto({ descripcion: e.target.value })}
              // El navegador trae a la vista solo el renglón que se escribe: con varios, el final del
              // recuadro podía quedar detrás de la barra. El margen descuenta lo que sobra de la reserva.
              // Solo al llegar con Tab: al volver a la ventana también hay foco, y la página saltaría.
              onKeyUp={(e) => {
                if (e.key !== "Tab" || e.altKey || e.ctrlKey) return;
                e.currentTarget.scrollIntoView({ block: "nearest" });
              }}
              className={cn(CLASES_CAMPO_SUELTO, "h-auto -scroll-my-3 py-3")}
              {...describirCampo({ id: "descripcion", error: errores.descripcion })}
            />
          </MarcoCampo>
          <Campo
            id="gramosScoop"
            etiqueta="Gramos por scoop (opcional)"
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

        {/* Separadas del producto: son lo que se vende de él. */}
        <section aria-labelledby="opciones" className="mt-4 flex flex-col gap-4">
          <h2 id="opciones" className={TITULO_BLOQUE}>
            Opciones
          </h2>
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
                  chica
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
        </section>

        <Avisos destino={resultado} hay={!!aviso || guardado} esperando={esperando}>
          {avisos}
        </Avisos>

        {preguntas.length > 0 && (
          <Pregunta
            onConfirmar={enviar}
            onCorregir={() => {
              enfocar("barra");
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
        )}
        {hayBarra && (
          <BarraGuardar sinGuardar={hayCambios(base, valores)} guardado={guardado && !esperando}>
            <button
              ref={botonGuardar}
              type="submit"
              disabled={subidas > 0}
              // Puede aparecer la pregunta, con "Sí, guardar" bajo el dedo.
              onClick={frenarDobleToque}
              className={BOTON_GUARDAR}
            >
              <Check aria-hidden strokeWidth={2.5} />
              {subidas > 0 ? "Subiendo la foto…" : esperando ? "Guardando…" : "Guardar"}
            </button>
          </BarraGuardar>
        )}
      </fieldset>
    </form>
  );
}
