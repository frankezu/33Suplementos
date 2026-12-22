import type { Variante } from "./variante";

export type GrupoCategoria = {
  nombre: string;
  /** Para el link a la sección: "Proteína" → "proteina". */
  ancla: string;
  variantes: Variante[];
};

function aAncla(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}

/** Solo las categorías con productos, en el orden en que vienen. */
export function agruparPorCategoria(variantes: Variante[]): GrupoCategoria[] {
  const grupos = new Map<string, Variante[]>();
  for (const v of variantes) {
    grupos.set(v.categoria, [...(grupos.get(v.categoria) ?? []), v]);
  }
  return [...grupos].map(([nombre, lista]) => ({
    nombre,
    ancla: aAncla(nombre),
    variantes: lista,
  }));
}
