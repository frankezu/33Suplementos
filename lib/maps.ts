/** Link que busca la dirección en Google Maps. Null si no hay dirección cargada. */
export function linkMaps(direccion: string): string | null {
  const texto = direccion.trim();
  if (!texto) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(texto)}`;
}
