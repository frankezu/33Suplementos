const LINK_DE_MAPS =
  /^https:\/\/(maps\.app\.goo\.gl\/|maps\.google\.com\/|www\.google\.com\/maps\/)/;

/** El link exacto del lugar o, si no hay uno válido, la búsqueda de la dirección. Null sin datos. */
export function linkMaps(direccion: string, linkExacto = ""): string | null {
  const link = linkExacto.trim();
  if (LINK_DE_MAPS.test(link)) return link;

  const texto = direccion.trim();
  if (!texto) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(texto)}`;
}
