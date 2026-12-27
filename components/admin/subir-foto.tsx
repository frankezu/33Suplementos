"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { achicarFoto } from "@/components/admin/achicar-foto";
import { BOTON_CANCELAR, BOTON_LIVIANO } from "@/components/admin/clases";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { llamar } from "@/components/admin/llamar";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Miniatura } from "@/components/producto/miniatura";
import type { Resultado } from "@/lib/admin/accion";
import { FOTO_ILEGIBLE, FOTO_PESADA, MAXIMO_BYTES } from "@/lib/admin/medidas";
import { SIN_SESION, SIN_SESION_FOTO } from "@/lib/admin/sin-sesion";
import { FOTO_DE_SUPABASE } from "@/lib/catalogo/modelo";
import { cn } from "@/lib/utils";

export type SubirFotoAccion = (datos: FormData) => Promise<Resultado<{ url: string }>>;

type SubirFotoProps = {
  id: string;
  /** La propia, como está en el formulario. */
  foto: string | null;
  /** La que se ve en la tienda cuando no hay propia: la del producto, en una opción. */
  respaldo?: string | null;
  /** Para escribir en el pote. */
  nombre: string;
  marca: string;
  /** De qué es la foto, para lectores de pantalla. */
  de: string;
  ayuda?: string;
  /** La de una opción se ve más chica que la del producto. */
  chica?: boolean;
  /** El error del formulario. */
  error?: string;
  /** Por qué no se subió la última foto elegida. Sigue hasta que se elija o se saque una. */
  fallo?: string;
  /** La foto cambió y todavía no se guardó el producto. */
  sinGuardar: boolean;
  onCambiar: (foto: string | null) => void;
  /** Null: ya no hay error de subida. */
  onFallo: (mensaje: string | null) => void;
  onSubiendo: (subiendo: boolean) => void;
  subir: SubirFotoAccion;
};

export function SubirFoto({
  id,
  foto,
  respaldo,
  nombre,
  marca,
  de,
  ayuda,
  chica,
  error,
  fallo,
  sinGuardar,
  onCambiar,
  onFallo,
  onSubiendo,
  subir,
}: SubirFotoProps) {
  const [subiendo, setSubiendo] = useState(false);
  const [lista, setLista] = useState(false);
  const elegir = useRef<HTMLInputElement>(null);

  const vista = foto?.trim() || respaldo?.trim() || "";
  const descripcion = [ayuda && `${id}-ayuda`, error && `${id}-error`, fallo && `${id}-fallo`]
    .filter(Boolean)
    .join(" ");

  async function mandar(archivo: File): Promise<string | null> {
    const chica = await achicarFoto(archivo).catch(() => null);
    if (!chica) return FOTO_ILEGIBLE;
    // Pasado el límite de Next, el error que llega no dice la causa.
    if (chica.size > MAXIMO_BYTES) return FOTO_PESADA;
    const datos = new FormData();
    datos.append("foto", chica);
    const respuesta = await llamar(() => subir(datos));
    if (!respuesta.ok) {
      if (respuesta.error === SIN_SESION) return SIN_SESION_FOTO;
      return respuesta.campos?.foto ?? respuesta.error;
    }
    onCambiar(respuesta.datos.url);
    setLista(true);
    return null;
  }

  async function alElegir(evento: React.ChangeEvent<HTMLInputElement>) {
    const campo = evento.currentTarget;
    const archivo = campo.files?.[0];
    // Vacío, para que elegir el mismo archivo otra vez vuelva a avisar.
    campo.value = "";
    if (!archivo) return;
    onFallo(null);
    setLista(false);
    setSubiendo(true);
    onSubiendo(true);
    try {
      const motivo = await mandar(archivo);
      if (motivo) onFallo(motivo);
    } finally {
      setSubiendo(false);
      onSubiendo(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {/* En una opción, la foto es más baja que los dos botones: se les reserva el lugar para que
          "Eliminar foto" aparezca sin mover nada. Desde `sm` entran en un renglón. */}
      <div className={cn("flex items-center gap-2", chica && "min-h-22 sm:min-h-16")}>
        {/* Una foto de otro sitio rompería la página con `next/image`: va el pote. */}
        <Miniatura
          foto={FOTO_DE_SUPABASE.test(vista) ? vista : null}
          nombre={nombre}
          marca={marca}
          // El fondo claro de las fotos, como en la tienda: la foto se mezcla con él.
          className={cn("shrink-0 bg-nicho", chica ? "w-16" : "w-24")}
        />
        <div className="relative flex min-w-0 flex-1 flex-wrap gap-x-2">
          {/* aria-disabled y no disabled: mientras sube, conserva el foco. */}
          <input
            ref={elegir}
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={alElegir}
            onClick={(evento) => {
              if (subiendo) evento.preventDefault();
            }}
            aria-disabled={subiendo || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={descripcion || undefined}
            // El campo es un punto, arriba del botón: abajo se suma el alto del botón, y arriba se
            // descuenta lo que sobra de la reserva.
            className="peer sr-only -scroll-mt-4 scroll-mb-12"
          />
          <label
            htmlFor={id}
            className={cn(
              BOTON_LIVIANO,
              "cursor-pointer peer-focus-visible:ring-3 peer-focus-visible:ring-accion peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-aria-disabled:cursor-not-allowed peer-aria-disabled:opacity-50",
            )}
          >
            <ImagePlus aria-hidden className="text-texto-suave" />
            <span>
              {subiendo ? "Subiendo…" : "Elegir foto"}
              <span className="sr-only"> de {de}</span>
            </span>
          </label>
          {!!foto?.trim() && (
            <button
              type="button"
              disabled={subiendo}
              onClick={(evento) => {
                // El botón desaparece: que el segundo toque no caiga en otra cosa.
                frenarDobleToque(evento);
                onFallo(null);
                setLista(false);
                onCambiar(null);
                elegir.current?.focus();
              }}
              className={BOTON_CANCELAR}
            >
              <Trash2 aria-hidden />
              <span>
                Eliminar foto<span className="sr-only"> de {de}</span>
              </span>
            </button>
          )}
        </div>
      </div>
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-sm text-texto-suave">
          {ayuda}
        </p>
      )}
      {/* Vacío no ocupa lugar, pero queda para que el lector de pantalla anuncie el cambio. */}
      <p role="status" className="text-sm text-texto-suave empty:sr-only">
        {subiendo ? (
          <span className="sr-only">Subiendo la foto de {de}…</span>
        ) : (
          sinGuardar &&
          `${lista ? "La foto quedó lista. " : ""}Guardá los cambios para que se vea en la tienda.`
        )}
      </p>
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
      {fallo && (
        <p id={`${id}-fallo`} role="alert" className="text-sm text-destructive">
          {fallo}
        </p>
      )}
      {fallo === SIN_SESION_FOTO && <EntrarEnOtraPestana />}
    </div>
  );
}
