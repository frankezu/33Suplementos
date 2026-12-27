import { FOTO_ILEGIBLE, MAXIMO_BYTES, medidas } from "@/lib/admin/medidas";

type Tipo = "image/webp" | "image/jpeg" | "image/png";

/**
 * WebP, salvo que el navegador no sepa crearlo (Safari devuelve un PNG): entonces lo que tiene
 * transparencia queda en PNG, si no pesa demasiado, y lo demás va como JPEG.
 */
export async function elegirCopia(
  pedir: (tipo: Tipo) => Promise<Blob>,
  transparente: () => boolean,
): Promise<Blob> {
  const webp = await pedir("image/webp");
  if (webp.type === "image/webp") return webp;
  if (transparente()) {
    const png = webp.type === "image/png" ? webp : await pedir("image/png");
    if (png.size <= MAXIMO_BYTES) return png;
  }
  return pedir("image/jpeg");
}

/** `pixeles` va de a cuatro: rojo, verde, azul y alfa. */
export function tieneTransparencia(pixeles: Uint8ClampedArray): boolean {
  for (let i = 3; i < pixeles.length; i += 4) if (pixeles[i] < 255) return true;
  return false;
}

// Con `<img>`, el navegador ya la endereza según cómo se sacó con el teléfono.
function abrir(archivo: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(archivo);
  return new Promise<HTMLImageElement>((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error(FOTO_ILEGIBLE));
    imagen.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}

/** La achica en el teléfono antes de mandarla. Conserva el nombre, por lo de "sin-fondo". */
export async function achicarFoto(archivo: File): Promise<File> {
  const imagen = await abrir(archivo);
  const { ancho, alto } = medidas(imagen.naturalWidth, imagen.naturalHeight);
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  const contexto = lienzo.getContext("2d");
  if (!contexto) throw new Error(FOTO_ILEGIBLE);
  contexto.imageSmoothingQuality = "high";
  contexto.drawImage(imagen, 0, 0, ancho, alto);

  const copia = await elegirCopia(
    (tipo) => {
      if (tipo === "image/jpeg") {
        // El JPEG no tiene transparencia: sin un fondo, quedaría negra.
        contexto.globalCompositeOperation = "destination-over";
        contexto.fillStyle = "white";
        contexto.fillRect(0, 0, ancho, alto);
      }
      return new Promise((resolver, rechazar) =>
        lienzo.toBlob(
          (blob) => (blob ? resolver(blob) : rechazar(new Error(FOTO_ILEGIBLE))),
          tipo,
          0.85,
        ),
      );
    },
    () => tieneTransparencia(contexto.getImageData(0, 0, ancho, alto).data),
  );
  return new File([copia], archivo.name, { type: copia.type });
}
