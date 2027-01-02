import { porcentajeOferta } from "./ofertas";
import { calcularScoops, type Scoops } from "./scoops";
import type { Variante } from "./variante";

/** Una variante como se elige en la tienda: "Chocolate 1 kg". */
export type Opcion = Pick<
  Variante,
  "id" | "tamano" | "precio" | "precioOferta" | "stock" | "imagen"
> & {
  etiqueta: string;
  /** Las de su página: la suya primero, después las extra del producto. Vacía si no hay ninguna. */
  fotos: string[];
  porcentajeOferta: number | null;
  /** Null si no se puede calcular. */
  scoops: Scoops | null;
};

export type Producto = Pick<Variante, "marca" | "submarca" | "nombre" | "categoria" | "descripcion"> & {
  id: number;
  /** Sabor o tamaño que comparten todas las opciones. Null si no hay nada en común. */
  comun: string | null;
  /** Una línea para la lista: "Chocolate · 1 kg", "4 sabores · 285 g". Null si no hay datos. */
  resumen: string | null;
  /** Lo que hay que elegir antes de agregar. Null si hay una sola opción con stock, o ninguna. */
  eleccion: "sabor" | "tamaño" | "opción" | null;
  /** Las opciones no cuestan todas lo mismo: el precio se muestra con "Desde". */
  variaPrecio: boolean;
  opciones: Opcion[];
};

const unir = (partes: (string | null)[], separador: string) =>
  partes.filter(Boolean).join(separador);

const distintos = (variantes: Variante[], campo: "sabor" | "tamano") => [
  ...new Set(variantes.map((v) => v[campo])),
];

function resumir(variantes: Variante[]): string | null {
  const sabores = distintos(variantes, "sabor");
  const tamanos = distintos(variantes, "tamano");
  // Si a alguna le falta justo lo que cambia, no se puede nombrar.
  if ([sabores, tamanos].some((lista) => lista.length > 1 && lista.includes(null))) {
    return `${variantes.length} opciones`;
  }
  const sabor = sabores.length > 1 ? `${sabores.length} sabores` : sabores[0];
  const tamano = tamanos.length > 2 ? `${tamanos.length} tamaños` : unir(tamanos, " o ");
  return unir([sabor, tamano], " · ") || null;
}

function queSeElige(variantes: Variante[]): Producto["eleccion"] {
  if (variantes.length < 2) return null;
  const cambiaSabor = distintos(variantes, "sabor").length > 1;
  const cambiaTamano = distintos(variantes, "tamano").length > 1;
  if (cambiaSabor === cambiaTamano) return "opción";
  return cambiaSabor ? "sabor" : "tamaño";
}

function aProducto(variantes: Variante[]): Producto {
  const [primera] = variantes;
  const mismoSabor = variantes.every((v) => v.sabor === primera.sabor);
  const mismoTamano = variantes.every((v) => v.tamano === primera.tamano);
  const conStock = variantes.filter((v) => v.stock > 0);
  // Lo que se anuncia en la lista es lo que se puede comprar; sin nada de stock, todo.
  const anunciadas = conStock.length > 0 ? conStock : variantes;

  return {
    id: primera.productoId,
    marca: primera.marca,
    submarca: primera.submarca,
    nombre: primera.nombre,
    categoria: primera.categoria,
    descripcion: primera.descripcion,
    comun:
      unir([mismoSabor ? primera.sabor : null, mismoTamano ? primera.tamano : null], " · ") || null,
    resumen: resumir(anunciadas),
    eleccion: queSeElige(conStock),
    variaPrecio: anunciadas.some((v) => v.precioVigente !== anunciadas[0].precioVigente),
    opciones: variantes.map((v, i) => ({
      id: v.id,
      tamano: v.tamano,
      precio: v.precio,
      precioOferta: v.precioOferta,
      stock: v.stock,
      imagen: v.imagen,
      fotos: [...new Set([v.imagen, ...v.fotosExtra])].filter((foto) => foto !== null),
      etiqueta:
        unir([mismoSabor ? null : v.sabor, mismoTamano ? null : v.tamano], " ") ||
        `Opción ${i + 1}`,
      porcentajeOferta: porcentajeOferta(v),
      scoops: calcularScoops(v),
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

/** La página del producto, con esa opción ya elegida. */
export function linkOpcion({ id, productoId }: Pick<Variante, "id" | "productoId">): string {
  return `/productos/${productoId}?opcion=${id}`;
}

/** El id de la opción que pide el link, o null. Puede no ser una del producto. */
export function opcionDelLink(busqueda: string): number | null {
  return Number(new URLSearchParams(busqueda).get("opcion")) || null;
}

/** Como se nombra un producto debajo de su marca: la submarca distingue a los que se llaman igual. */
export function nombreConSubmarca({ submarca, nombre }: Pick<Producto, "submarca" | "nombre">) {
  return unir([submarca, nombre], " ");
}

/** Lo agotado va al final; el resto queda como estaba. */
export function conStockPrimero(productos: Producto[]): Producto[] {
  const hay = (p: Producto) => disponibles(p).length > 0;
  return [...productos.filter(hay), ...productos.filter((p) => !hay(p))];
}

/** Las opciones que se pueden comprar. */
export function disponibles({ opciones }: Pick<Producto, "opciones">): Opcion[] {
  return opciones.filter((o) => o.stock > 0);
}

/** El mayor descuento entre lo que hay. "Hasta" si no todas las opciones lo tienen. */
export function descuentoDe(
  producto: Pick<Producto, "opciones">,
): { porcentaje: number; hasta: boolean } | null {
  const porcentajes = disponibles(producto).map((o) => o.porcentajeOferta ?? 0);
  const porcentaje = Math.max(0, ...porcentajes);
  if (porcentaje === 0) return null;
  return { porcentaje, hasta: porcentajes.some((p) => p !== porcentaje) };
}

/** La que se muestra mientras no se elige: la más barata que se puede comprar; sin stock, de todas. */
export function opcionInicial({ opciones }: Producto): Opcion {
  const precio = (o: Opcion) => o.precioOferta ?? o.precio;
  const hay = disponibles({ opciones });
  const [masBarata] = [...(hay.length ? hay : opciones)].sort((a, b) => precio(a) - precio(b));
  return masBarata;
}

/** La que aparece elegida en la página del producto. Null si primero hay que elegir. */
export function elegidaAlAbrir(p: Producto): Opcion | null {
  return p.eleccion ? null : opcionInicial(p);
}

const PEDIDO = {
  sabor: "Elegí el sabor",
  tamaño: "Elegí el tamaño",
  opción: "Elegí una opción",
};

/** El título de las opciones. */
export function textoElegir(eleccion: Producto["eleccion"]): string {
  return PEDIDO[eleccion ?? "opción"];
}

export function textoStock(stock: number): string {
  if (stock === 0) return "Fuera de stock";
  return stock === 1 ? "Queda 1 unidad" : `Quedan ${stock} unidades`;
}

/** Las fotos recortadas se reconocen por el nombre del archivo: "whey-sin-fondo.webp". */
export function esSinFondo(url: string | null): boolean {
  return /sin(?:[-_ ]|%20)?fondo/i.test(url ?? "");
}
