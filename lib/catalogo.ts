import "server-only";
import { filaAVariante } from "@/lib/catalogo/modelo";
import type { Variante } from "@/lib/catalogo/variante";
import { filaAConfig, type ConfigTienda } from "@/lib/config";
import { getSupabase } from "@/lib/supabase";

const COLUMNAS = "*, productos(*, marcas(nombre), categorias(*))";

function aVariantes(filas: { id?: unknown }[]): Variante[] {
  return filas.flatMap((fila) => {
    const variante = filaAVariante(fila);
    if (!variante) console.warn("[catalogo] fila inválida", fila.id);
    return variante ?? [];
  });
}

// Con `Infinity`, restar dos sin orden daría NaN.
const SIN_ORDEN = Number.MAX_SAFE_INTEGER;

type Campo = "categoria" | "marca" | "submarca" | "nombre" | "sabor" | "tamano";

function porTexto(a: Variante, b: Variante, campos: Campo[]): number {
  for (const campo of campos) {
    const orden = (a[campo] ?? "").localeCompare(b[campo] ?? "", "es", { numeric: true });
    if (orden !== 0) return orden;
  }
  return 0;
}

function comparar(a: Variante, b: Variante): number {
  return (
    (a.ordenCategoria ?? SIN_ORDEN) - (b.ordenCategoria ?? SIN_ORDEN) ||
    porTexto(a, b, ["categoria", "marca", "submarca", "nombre", "sabor"]) ||
    a.precioVigente - b.precioVigente ||
    porTexto(a, b, ["tamano"]) ||
    a.id - b.id
  );
}

/** Variantes que se muestran en la tienda, ordenadas. */
export async function getCatalogo(): Promise<Variante[]> {
  const { data, error } = await getSupabase().from("variantes").select(COLUMNAS);
  if (error) throw new Error(`No se pudo leer el catálogo: ${error.message}`);
  return aVariantes(data)
    .filter((v) => v.visible)
    .sort(comparar);
}

/** Variantes pedidas, incluidas las no visibles: el cálculo del pedido las marca como inválidas. */
export async function getVariantesPorId(ids: number[]): Promise<Variante[]> {
  const { data, error } = await getSupabase().from("variantes").select(COLUMNAS).in("id", ids);
  if (error) throw new Error(`No se pudieron leer las variantes: ${error.message}`);
  return aVariantes(data);
}

export async function getConfig(): Promise<ConfigTienda> {
  const { data, error } = await getSupabase().from("config").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(`No se pudo leer la configuración: ${error.message}`);
  return filaAConfig(data);
}
