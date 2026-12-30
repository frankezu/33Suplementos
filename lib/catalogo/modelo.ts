import { z } from "zod";
import { ofertaVigente, type Variante } from "./variante";

// El editor de Supabase puede guardar "" en lugar de NULL: los dos son "sin dato".
const textoOpcional = z
  .string()
  .nullable()
  .transform((texto) => texto?.trim() || null);

// Mismo origen que `images.remotePatterns` en next.config.ts: con otro, next/image tira error.
export const FOTO_DE_SUPABASE = /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\//;

/** Una foto de otro sitio cuenta como "sin foto". */
const foto = textoOpcional.transform((url) => (url && FOTO_DE_SUPABASE.test(url) ? url : null));

// Una foto mala, o una base sin la columna, no puede ocultar el producto ni las demás.
const fotosExtra = z
  .array(z.unknown())
  .catch([])
  .transform((fotos) =>
    fotos.flatMap((url) => (typeof url === "string" && FOTO_DE_SUPABASE.test(url) ? url : [])),
  );

// Un dato inválido, o una base sin estas columnas, solo oculta el precio por scoop.
const gramosOpcionales = z.number().positive().nullable().catch(null);

const filaSchema = z.object({
  id: z.int().positive(),
  producto_id: z.int().positive(),
  sabor: textoOpcional,
  tamano: textoOpcional,
  gramos: gramosOpcionales,
  precio: z.int().positive(),
  precio_oferta: z.int().positive().nullable(),
  stock: z.int().nonnegative(),
  imagen: foto,
  activo: z.boolean(),
  productos: z.object({
    submarca: textoOpcional,
    nombre: z.string(),
    descripcion: z.string(),
    imagen: foto,
    fotos: fotosExtra,
    activo: z.boolean(),
    gramos_scoop: gramosOpcionales,
    marcas: z.object({ nombre: z.string() }),
    categorias: z.object({
      nombre: z.string(),
      gramos_scoop: gramosOpcionales,
      // Sin la columna, las categorías van por orden alfabético.
      orden: z.int().nullable().catch(null),
    }),
  }),
});

/** Convierte una fila de `variantes` con su producto, marca y categoría. Null si no es válida. */
export function filaAVariante(fila: unknown): Variante | null {
  const resultado = filaSchema.safeParse(fila);
  if (!resultado.success) return null;

  const { productos: producto, ...variante } = resultado.data;
  const precioOferta = ofertaVigente(variante.precio, variante.precio_oferta);

  return {
    id: variante.id,
    productoId: variante.producto_id,
    marca: producto.marcas.nombre,
    submarca: producto.submarca,
    nombre: producto.nombre,
    categoria: producto.categorias.nombre,
    ordenCategoria: producto.categorias.orden,
    sabor: variante.sabor,
    tamano: variante.tamano,
    precio: variante.precio,
    precioOferta,
    precioVigente: precioOferta ?? variante.precio,
    stock: variante.stock,
    visible: variante.activo && producto.activo,
    imagen: variante.imagen ?? producto.imagen,
    fotosExtra: producto.fotos,
    descripcion: producto.descripcion,
    gramos: variante.gramos,
    gramosScoop: producto.gramos_scoop ?? producto.categorias.gramos_scoop,
  };
}
