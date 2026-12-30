// Sin Zod a propósito: esto también lo usa el navegador.

export type Variante = {
  id: number;
  productoId: number;
  marca: string;
  submarca: string | null;
  nombre: string;
  categoria: string;
  /** 1 va primero. Null: al final. */
  ordenCategoria: number | null;
  sabor: string | null;
  tamano: string | null;
  precio: number;
  /** Solo si es menor que el precio; si no, null. */
  precioOferta: number | null;
  precioVigente: number;
  stock: number;
  visible: boolean;
  imagen: string | null;
  /** Las del producto que se ven solo en su página, después de `imagen`. */
  fotosExtra: string[];
  descripcion: string;
  /** Contenido neto. Null si no está cargado. */
  gramos: number | null;
  /** Del producto o, si no tiene, de su categoría. Null si no se mide en scoops. */
  gramosScoop: number | null;
};

/** La oferta vale solo si es menor que el precio; si no, null. */
export function ofertaVigente(precio: number, oferta: number | null): number | null {
  return oferta !== null && oferta < precio ? oferta : null;
}

type Nombre = Pick<Variante, "marca" | "submarca" | "nombre" | "sabor" | "tamano">;

/** Nombre completo para mostrar, sin los datos vacíos. */
export function titulo(v: Nombre): string {
  return [v.marca, v.submarca, v.nombre, v.sabor, v.tamano].filter(Boolean).join(" ");
}
