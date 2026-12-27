// Sin `server-only`: lo usa el formulario de producto, en el navegador.
import { z } from "zod";
import { aValores, type Valores } from "@/lib/admin/formulario";
import type { ProductoConVersion } from "@/lib/admin/productos";
import { entradaSchema } from "@/lib/admin/validaciones";
import { crearAlmacen } from "@/lib/almacen";

// Dura lo que dura la pestaña. En Ajustes no hay borrador, a propósito: un CVU a medio escribir
// podría parecer el guardado.
const almacen = crearAlmacen("sessionStorage", "33s-borradores");

const borradorSchema = z.object({
  version: z.string().nullable(),
  valores: entradaSchema.extend({
    opciones: z.array(
      entradaSchema.shape.opciones.element.extend({
        clave: z.string().regex(/^[no]\d+$/),
        stockGuardado: z.number().nullable(),
      }),
    ),
  }) satisfies z.ZodType<Valores>,
});

const claveDe = (id: number | null) => String(id ?? "nuevo");

/** Uno por producto. Se revisa cada uno recién al usarlo. */
function leerTodos(): Record<string, unknown> {
  try {
    return z.record(z.string(), z.unknown()).parse(JSON.parse(almacen.leer() ?? "{}"));
  } catch {
    return {};
  }
}

/**
 * No cuentan el orden de los campos, que en un borrador leído es otro, ni la clave de cada opción,
 * que es solo de la pantalla: una vacía es igual a otra vacía.
 */
const comparable = (valores: Valores) =>
  JSON.stringify(valores, (campo, valor) => {
    if (campo === "clave") return undefined;
    return valor && typeof valor === "object" && !Array.isArray(valor)
      ? Object.fromEntries(Object.entries(valor).sort())
      : valor;
  });

/** Si lo escrito es distinto de lo que está guardado. */
export function hayCambios(producto: ProductoConVersion | null, valores: Valores): boolean {
  return comparable(valores) !== comparable(aValores(producto));
}

/**
 * Con la versión del producto sobre la que se está escribiendo. Null: se está creando. Si se
 * deshizo lo escrito, no queda nada que recuperar.
 */
export function guardarBorrador(producto: ProductoConVersion | null, valores: Valores): void {
  if (!hayCambios(producto, valores)) return borrarBorrador(producto?.id ?? null);
  const borrador = { version: producto?.version ?? null, valores };
  almacen.guardar(JSON.stringify({ ...leerTodos(), [claveDe(producto?.id ?? null)]: borrador }));
}

export function borrarBorrador(id: number | null): void {
  const todos = leerTodos();
  delete todos[claveDe(id)];
  almacen.guardar(JSON.stringify(todos));
}

/** Lo que quedó sin guardar de este producto. Si no sirve o el producto cambió, se tira. */
export function leerBorrador(producto: ProductoConVersion | null): Valores | null {
  const id = producto?.id ?? null;
  const guardado = leerTodos()[claveDe(id)];
  if (guardado === undefined) return null;
  const { data } = borradorSchema.safeParse(guardado);
  if (data?.version !== (producto?.version ?? null)) {
    borrarBorrador(id);
    return null;
  }
  // Una venta no cambia la versión: el stock que se muestra es el de ahora.
  const stock = new Map(producto?.opciones.map((opcion) => [opcion.id, opcion.stock]));
  return {
    ...data.valores,
    opciones: data.valores.opciones.map((opcion) => ({
      ...opcion,
      stockGuardado: opcion.id === null ? null : (stock.get(opcion.id) ?? opcion.stockGuardado),
    })),
  };
}
