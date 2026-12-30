import "server-only";
import { createHash } from "node:crypto";
import type { ProductoAdmin } from "@/lib/admin/productos";
import type { ProductoValidado } from "@/lib/admin/validaciones";

/**
 * Cambia si cambia algo de lo que se guarda con el formulario. El stock queda afuera: una venta
 * en el medio no puede frenar a quien está editando.
 */
export function versionDe(p: Omit<ProductoValidado, "id">): string {
  const opciones = p.opciones
    .map((o) => [o.id, o.sabor, o.tamano, o.gramos, o.precio, o.precioOferta, o.imagen, o.activo])
    .sort(([a], [b]) => Number(a) - Number(b));
  const datos = [
    p.marca,
    p.submarca,
    p.nombre,
    p.categoriaId,
    p.descripcion,
    p.imagen,
    p.fotos,
    p.gramosScoop,
    p.activo,
    opciones,
  ];
  return createHash("sha256").update(JSON.stringify(datos)).digest("hex").slice(0, 16);
}

/** Si lo que se manda ya está en la base: se guardó, pero la respuesta no llegó al teléfono. */
export function yaEstaGuardado(actual: ProductoAdmin, enviado: ProductoValidado): boolean {
  const minusculas = (texto: string) => texto.trim().toLowerCase();
  return (
    versionDe(actual) ===
    versionDe({
      ...enviado,
      // La base compara la marca sin mayúsculas y deja la que ya tenía.
      marca: minusculas(enviado.marca) === minusculas(actual.marca) ? actual.marca : enviado.marca,
      // Una opción nueva todavía no sabe su id; el sabor y el tamaño no se repiten.
      opciones: enviado.opciones.map((opcion) => ({
        ...opcion,
        id:
          opcion.id ??
          actual.opciones.find((o) => o.sabor === opcion.sabor && o.tamano === opcion.tamano)?.id ??
          null,
      })),
    })
  );
}
