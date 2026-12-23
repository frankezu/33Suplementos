import { porcentajeOferta } from "./ofertas";
import type { Variante } from "./variante";

/** Una variante como se elige en la tienda: "Chocolate 1 kg". */
export type Opcion = Pick<
  Variante,
  "id" | "tamano" | "precio" | "precioOferta" | "stock" | "imagen"
> & {
  etiqueta: string;
  porcentajeOferta: number | null;
};

export type Producto = Pick<Variante, "marca" | "submarca" | "nombre" | "categoria" | "descripcion"> & {
  id: number;
  /** Sabor o tamaño que comparten todas las opciones. Null si no hay nada en común. */
  comun: string | null;
  /** Una línea para la lista: "Chocolate · 1 kg", "4 sabores · 285 g". Null si no hay datos. */
  resumen: string | null;
  /** Las opciones no cuestan todas lo mismo: el precio se muestra con "Desde". */
  variaPrecio: boolean;
  opciones: Opcion[];
};

const unir = (partes: (string | null)[], separador: string) =>
  partes.filter(Boolean).join(separador);

function resumir(variantes: Variante[], mismoSabor: boolean, mismoTamano: boolean): string | null {
  const [{ sabor, tamano }] = variantes;
  const n = variantes.length;
  if (!mismoSabor && !mismoTamano) return `${n} opciones`;
  const partes = [
    mismoSabor ? sabor : `${n} sabores`,
    mismoTamano ? tamano : `${n} tamaños`,
  ];
  return unir(partes, " · ") || null;
}

function aProducto(variantes: Variante[]): Producto {
  const [primera] = variantes;
  const mismoSabor = variantes.every((v) => v.sabor === primera.sabor);
  const mismoTamano = variantes.every((v) => v.tamano === primera.tamano);

  return {
    id: primera.productoId,
    marca: primera.marca,
    submarca: primera.submarca,
    nombre: primera.nombre,
    categoria: primera.categoria,
    descripcion: primera.descripcion,
    comun:
      unir([mismoSabor ? primera.sabor : null, mismoTamano ? primera.tamano : null], " · ") || null,
    resumen: resumir(variantes, mismoSabor, mismoTamano),
    variaPrecio: variantes.some((v) => v.precioVigente !== primera.precioVigente),
    opciones: variantes.map((v, i) => ({
      id: v.id,
      tamano: v.tamano,
      precio: v.precio,
      precioOferta: v.precioOferta,
      stock: v.stock,
      imagen: v.imagen,
      etiqueta:
        unir([mismoSabor ? null : v.sabor, mismoTamano ? null : v.tamano], " ") ||
        `Opción ${i + 1}`,
      porcentajeOferta: porcentajeOferta(v),
    })),
  };
}

/** Un producto con todas sus variantes, en el orden en que vienen. */
export function agruparPorProducto(variantes: Variante[]): Producto[] {
  const grupos = new Map<number, Variante[]>();
  for (const v of variantes) {
    grupos.set(v.productoId, [...(grupos.get(v.productoId) ?? []), v]);
  }
  return [...grupos.values()].map(aProducto);
}

/** La que aparece elegida al entrar: la más barata que se puede comprar. */
export function opcionInicial({ opciones }: Producto): Opcion {
  const precio = (o: Opcion) => o.precioOferta ?? o.precio;
  const [masBarata] = opciones.filter((o) => o.stock > 0).sort((a, b) => precio(a) - precio(b));
  return masBarata ?? opciones[0];
}

export function textoStock(stock: number): string {
  if (stock === 0) return "Sin stock";
  return stock === 1 ? "Queda 1 unidad" : `Quedan ${stock} unidades`;
}

/** Las fotos recortadas se reconocen por el nombre del archivo: "whey-sin-fondo.webp". */
export function esSinFondo(url: string | null): boolean {
  return /sin(?:[-_ ]|%20)?fondo/i.test(url ?? "");
}

/** Para la portada: con foto sin fondo y con stock, una por producto. */
export function destacados(variantes: Variante[], maximo: number): Variante[] {
  const vistos = new Set<number>();
  return variantes
    .filter((v) => {
      if (!esSinFondo(v.imagen) || v.stock === 0 || vistos.has(v.productoId)) return false;
      vistos.add(v.productoId);
      return true;
    })
    .slice(0, maximo);
}
