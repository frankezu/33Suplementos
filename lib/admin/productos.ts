import "server-only";
import { z } from "zod";
import { ErrorParaMostrar } from "@/lib/admin/accion";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { PRODUCTO_REPETIDO, type ProductoValidado } from "@/lib/admin/validaciones";
import { versionDe } from "@/lib/admin/version";
import { FOTO_DE_SUPABASE } from "@/lib/catalogo/modelo";
import { porOrden, porTexto, SIN_ORDEN } from "@/lib/catalogo/orden";
import { ofertaVigente } from "@/lib/catalogo/variante";
import { getSupabase } from "@/lib/supabase";

export type OpcionAdmin = {
  id: number;
  sabor: string | null;
  tamano: string | null;
  gramos: number | null;
  precio: number;
  precioOferta: number | null;
  stock: number;
  imagen: string | null;
  activo: boolean;
};

export type ProductoAdmin = {
  id: number;
  marca: string;
  submarca: string | null;
  nombre: string;
  categoriaId: number;
  categoria: string;
  descripcion: string;
  imagen: string | null;
  /** Las que se ven en su página después de `imagen`, en orden. */
  fotos: string[];
  gramosScoop: number | null;
  activo: boolean;
  opciones: OpcionAdmin[];
};

/** Con qué comparar al guardar, para no pisar lo que cambió otro teléfono. */
export type ProductoConVersion = ProductoAdmin & { version: string };

const COLUMNAS = "*, marcas(nombre), categorias(nombre, orden), variantes(*)";

// El editor de Supabase puede guardar "" en lugar de NULL: los dos son "sin dato".
const textoOpcional = z
  .string()
  .nullable()
  .catch(null)
  .transform((texto) => texto?.trim() || null);

const gramosOpcionales = z.number().positive().nullable().catch(null);

// La foto va tal como está en la base: es lo que se edita.
const imagen = z.string().nullable().catch(null);

// Sin la columna, o con algo que no es texto, el producto se lee igual.
const fotos = z
  .array(z.unknown())
  .catch([])
  .transform((lista) => lista.filter((foto) => typeof foto === "string"));

const opcionSchema = z.object({
  id: z.int().positive(),
  sabor: textoOpcional,
  tamano: textoOpcional,
  gramos: gramosOpcionales,
  precio: z.int().positive(),
  precio_oferta: z.int().positive().nullable().catch(null),
  stock: z.int().nonnegative(),
  imagen,
  activo: z.boolean(),
});

const productoSchema = z.object({
  id: z.int().positive(),
  submarca: textoOpcional,
  nombre: z.string(),
  categoria_id: z.int().positive(),
  descripcion: z.string().catch(""),
  imagen,
  fotos,
  gramos_scoop: gramosOpcionales,
  activo: z.boolean(),
  marcas: z.object({ nombre: z.string() }),
  categorias: z.object({ nombre: z.string(), orden: z.int().nullable().catch(null) }),
  variantes: z.array(z.unknown()),
});

export function precioActual({ precio, precioOferta }: OpcionAdmin): number {
  return ofertaVigente(precio, precioOferta) ?? precio;
}

function compararOpciones(a: OpcionAdmin, b: OpcionAdmin): number {
  return (
    porTexto(a, b, ["sabor"]) ||
    precioActual(a) - precioActual(b) ||
    porTexto(a, b, ["tamano"]) ||
    a.id - b.id
  );
}

/** Una fila inválida se saltea y queda en el log: no puede tirar abajo la página. */
function leerFila<T>(esquema: z.ZodType<T>, fila: unknown, que: string): T | null {
  const resultado = esquema.safeParse(fila);
  if (resultado.success) return resultado.data;
  console.warn(`[panel] ${que} inválido`, (fila as { id?: unknown } | null)?.id);
  return null;
}

function aProducto(fila: unknown) {
  const producto = leerFila(productoSchema, fila, "producto");
  if (!producto) return null;
  const opciones = producto.variantes
    .flatMap((variante) => {
      const opcion = leerFila(opcionSchema, variante, "opción");
      if (!opcion) return [];
      const { precio_oferta, ...resto } = opcion;
      return { ...resto, precioOferta: precio_oferta };
    })
    .sort(compararOpciones);
  return {
    orden: producto.categorias.orden ?? SIN_ORDEN,
    datos: {
      id: producto.id,
      marca: producto.marcas.nombre,
      submarca: producto.submarca,
      nombre: producto.nombre,
      categoriaId: producto.categoria_id,
      categoria: producto.categorias.nombre,
      descripcion: producto.descripcion,
      imagen: producto.imagen,
      fotos: producto.fotos,
      gramosScoop: producto.gramos_scoop,
      activo: producto.activo,
      opciones,
    } satisfies ProductoAdmin,
  };
}

/** Todos, también los ocultos, en el orden de la tienda. */
export async function listarProductos(): Promise<ProductoAdmin[]> {
  const { data, error } = await getSupabase().from("productos").select(COLUMNAS);
  if (error) throw errorDeBase("leer los productos", error);
  return (data as unknown[])
    .flatMap((fila) => aProducto(fila) ?? [])
    .sort(
      ({ orden: ordenA, datos: a }, { orden: ordenB, datos: b }) =>
        ordenA - ordenB ||
        porTexto(a, b, ["categoria", "marca", "submarca", "nombre"]) ||
        a.id - b.id,
    )
    .map(({ datos }) => datos);
}

/** La del producto o, si no tiene, la de una opción. Null: no hay ninguna que se pueda mostrar. */
export function fotoDeProducto({
  imagen,
  opciones,
}: {
  imagen: string | null;
  opciones: { imagen: string | null }[];
}): string | null {
  const fotos = [imagen, ...opciones.map((opcion) => opcion.imagen)];
  // Una de otro sitio, cargada a mano en la base, rompería toda la lista.
  return fotos.find((foto) => foto && FOTO_DE_SUPABASE.test(foto)) ?? null;
}

export async function leerProducto(id: number): Promise<ProductoConVersion | null> {
  const { data, error } = await getSupabase()
    .from("productos")
    .select(COLUMNAS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw errorDeBase("leer el producto", error);
  const producto = data ? aProducto(data)?.datos : null;
  return producto ? { ...producto, version: versionDe(producto) } : null;
}

const REPETIDOS: Record<string, string> = {
  // El formulario ya frena las repetidas que muestra: esta es una que no se ve.
  "23505": "Ya hay una opción guardada con ese sabor y tamaño. Recargá la página para verla.",
  PR001: PRODUCTO_REPETIDO,
};

/** Crea o cambia el producto con sus opciones, todo o nada. Devuelve su id. */
export async function guardarProducto(p: ProductoValidado): Promise<number> {
  const { categoriaId, gramosScoop, opciones, ...producto } = p;
  const { data, error } = await getSupabase().rpc("guardar_producto", {
    p_producto: { ...producto, categoria_id: categoriaId, gramos_scoop: gramosScoop },
    p_variantes: opciones.map(({ precioOferta, ...opcion }) => ({
      ...opcion,
      precio_oferta: precioOferta,
    })),
  });
  if (error) {
    const repetido = REPETIDOS[error.code];
    if (repetido) throw new ErrorParaMostrar(repetido);
    throw errorDeBase("guardar el producto", error);
  }
  return data as number;
}

/** Lo que el formulario ofrece para elegir. */
export async function opcionesDelFormulario(): Promise<{
  marcas: string[];
  categorias: { id: number; nombre: string }[];
}> {
  const supabase = getSupabase();
  const [marcas, categorias] = await Promise.all([
    supabase.from("marcas").select("nombre"),
    supabase.from("categorias").select("id, nombre, orden"),
  ]);
  const error = marcas.error ?? categorias.error;
  if (error) throw errorDeBase("leer las marcas y categorías", error);
  return {
    marcas: (marcas.data as { nombre: string }[])
      .map(({ nombre }) => nombre)
      .sort((a, b) => a.localeCompare(b, "es")),
    categorias: (categorias.data as { id: number; nombre: string; orden: number | null }[])
      .sort(porOrden)
      .map(({ id, nombre }) => ({ id, nombre })),
  };
}

/**
 * Solo cambia si el stock sigue en `desde`: un pedido pagado u otro teléfono pueden haberlo
 * movido. Si no cambió, devuelve el que hay.
 */
export async function cambiarStock({
  id,
  desde,
  hasta,
}: {
  id: number;
  desde: number;
  hasta: number;
}): Promise<{ cambiado: boolean; stock: number }> {
  const { data, error } = await getSupabase()
    .from("variantes")
    .update({ stock: hasta })
    .eq("id", id)
    .eq("stock", desde)
    .select("id");
  if (error) throw errorDeBase("cambiar el stock", error);
  if (data.length > 0) return { cambiado: true, stock: hasta };

  const actual = await getSupabase().from("variantes").select("stock").eq("id", id).maybeSingle();
  if (actual.error) throw errorDeBase("leer el stock", actual.error);
  if (!actual.data) throw errorDeBase("leer el stock", { code: "sin opción" });
  return { cambiado: false, stock: actual.data.stock };
}
