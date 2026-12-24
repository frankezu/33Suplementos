/** Descarga un archivo armado en el navegador. */
export function descargar(contenido: Uint8Array<ArrayBuffer>, tipo: string, nombre: string): void {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nombre;
  link.click();
  // Con tiempo de sobra: algunos celulares lo leen recién cuando el cliente acepta la descarga.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
