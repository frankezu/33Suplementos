import { z } from "zod";
import type { Variante } from "./variante";

// El editor de Supabase puede guardar "" en lugar de NULL: los dos son "sin dato".
const textoOpcional = z
  .string()
  .nullable()
  .transform((texto) => texto?.trim() || null);

const filaSchema = z.object({
  id: z.int().positive(),
  producto_id: z.int().positive(),
  sabor: textoOpcional,
  tamano: textoOpcional,
  precio: z.int().positive(),
  precio_oferta: z.int().positive().nullable(),
  stock: z.int().nonnegative(),
  imagen: textoOpcional,
  activo: z.boolean(),
  productos: z.object({
    submarca: textoOpcional,
    nombre: z.string(),
    descripcion: z.string(),
    imagen: textoOpcional,
    activo: z.boolean(),
    marcas: z.object({ nombre: z.string() }),
    categorias: z.object({ nombre: z.string() }),
  }),
});

/** Convierte una fila de `variantes` con su producto, marca y categoría. Null si no es válida. */
export function filaAVariante(fila: unknown): Variante | null {
  const resultado = filaSchema.safeParse(fila);
  if (!resultado.success) return null;

  const { productos: producto, ...variante } = resultado.data;
  const oferta = variante.precio_oferta;
  const precioOferta = oferta !== null && oferta < variante.precio ? oferta : null;

  return {
    id: variante.id,
    productoId: variante.producto_id,
    marca: producto.marcas.nombre,
    submarca: producto.submarca,
    nombre: producto.nombre,
    categoria: producto.categorias.nombre,
    sabor: variante.sabor,
    tamano: variante.tamano,
    precio: variante.precio,
    precioOferta,
    precioVigente: precioOferta ?? variante.precio,
    stock: variante.stock,
    visible: variante.activo && producto.activo,
    imagen: variante.imagen ?? producto.imagen,
    descripcion: producto.descripcion,
  };
}
