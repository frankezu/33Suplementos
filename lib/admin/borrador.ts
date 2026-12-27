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
 * Con la versión del producto sobre la que se está escribiendo. Null: se está creando. Si se
 * deshizo lo escrito, no queda nada que recuperar.
 */
export function guardarBorrador(producto: ProductoConVersion | null, valores: Valores): void {
  if (JSON.stringify(valores) === JSON.stringify(aValores(producto))) {
    return borrarBorrador(producto?.id ?? null);
  }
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
