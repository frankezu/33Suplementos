"use client";

import { ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { BOTON_CANCELAR, BOTON_LIVIANO } from "@/components/admin/clases";
import { EntrarEnOtraPestana } from "@/components/admin/guardado";
import { mandarFoto, type SubirFotoAccion } from "@/components/admin/mandar-foto";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { Miniatura } from "@/components/producto/miniatura";
import { SIN_SESION_FOTO } from "@/lib/admin/sin-sesion";
import { MAXIMO_FOTOS } from "@/lib/admin/validaciones";
import { FOTO_DE_SUPABASE } from "@/lib/catalogo/modelo";
import { cn } from "@/lib/utils";

type MasFotosProps = {
  id: string;
  /** En el orden en que se ven, como están en el formulario. */
  fotos: string[];
  /** Para escribir en el pote. */
  nombre: string;
  marca: string;
  /** El error del formulario. */
  error?: string;
  /** Por qué no se subió la última foto elegida. */
  fallo?: string;
  /** Las fotos cambiaron y todavía no se guardó el producto. */
  sinGuardar: boolean;
  // Avisan qué cambió, y no la lista nueva: mientras una sube, otra se puede eliminar o mover.
  onAgregar: (foto: string) => void;
  onEliminar: (foto: string) => void;
  /** Cambia de lugar con la anterior. */
  onAdelantar: (foto: string) => void;
  /** Null: ya no hay error de subida. */
  onFallo: (mensaje: string | null) => void;
  onSubiendo: (subiendo: boolean) => void;
  subir: SubirFotoAccion;
};

/** Las fotos que se ven en la página del producto, después de la principal. */
export function MasFotos({
  id,
  fotos,
  nombre,
  marca,
  error,
  fallo,
  sinGuardar,
  onAgregar,
  onEliminar,
  onAdelantar,
  onFallo,
  onSubiendo,
  subir,
}: MasFotosProps) {
  const [subiendo, setSubiendo] = useState(false);
  const base = useId();
  const elegir = useRef<HTMLInputElement>(null);
  /** El botón que toma el foco cuando la lista ya cambió: el que se tocó pudo desaparecer. */
  const porEnfocar = useRef<string | null>(null);

  const idBoton = (que: "mover" | "eliminar", lugar: number) => `${base}-${que}-${lugar}`;
  const descripcion = [`${id}-ayuda`, error && `${id}-error`, fallo && `${id}-fallo`]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (!porEnfocar.current) return;
    (document.getElementById(porEnfocar.current) ?? elegir.current)?.focus();
    porEnfocar.current = null;
  }, [fotos]);

  async function alElegir(evento: React.ChangeEvent<HTMLInputElement>) {
    const campo = evento.currentTarget;
    const archivo = campo.files?.[0];
    // Vacío, para que elegir el mismo archivo otra vez vuelva a avisar.
    campo.value = "";
    if (!archivo) return;
    onFallo(null);
    setSubiendo(true);
    onSubiendo(true);
    try {
      const resultado = await mandarFoto(archivo, subir);
      if ("motivo" in resultado) return onFallo(resultado.motivo);
      // Con la última que entra, "Agregar foto" desaparece y se llevaría el foco.
      if (document.activeElement === campo && fotos.length + 1 >= MAXIMO_FOTOS) {
        porEnfocar.current = idBoton("eliminar", MAXIMO_FOTOS - 1);
      }
      onAgregar(resultado.url);
    } finally {
      setSubiendo(false);
      onSubiendo(false);
    }
  }

  return (
    <div role="group" aria-labelledby={`${id}-titulo`} className="flex flex-col gap-2">
      <p id={`${id}-titulo`} className="text-sm leading-none font-medium">
        Más fotos (opcional)
      </p>
      <p id={`${id}-ayuda`} className="text-sm text-texto-suave">
        Se ven en la página del producto, después de la principal. Por ejemplo, el dorso o la tabla
        nutricional.
      </p>
      {fotos.length > 0 && (
        <ol className="flex flex-col gap-2">
          {fotos.map((foto, i) => (
            <li key={i} className="flex items-center gap-2">
              {/* Una foto de otro sitio rompería la página con `next/image`: va el pote. */}
              <Miniatura
                foto={FOTO_DE_SUPABASE.test(foto) ? foto : null}
                nombre={nombre}
                marca={marca}
                className="w-16 shrink-0 bg-nicho"
              />
              <div className="flex min-w-0 flex-1 flex-wrap gap-x-2">
                {/* Primero, así queda en el mismo lugar en todos los renglones. */}
                <button
                  type="button"
                  id={idBoton("eliminar", i)}
                  onClick={(evento) => {
                    // Al irse el renglón, el de abajo sube hasta el dedo.
                    frenarDobleToque(evento);
                    porEnfocar.current = idBoton("eliminar", Math.min(i, fotos.length - 2));
                    onEliminar(foto);
                  }}
                  className={BOTON_CANCELAR}
                >
                  <Trash2 aria-hidden />
                  <span>
                    Eliminar foto<span className="sr-only"> {i + 1}</span>
                  </span>
                </button>
                {i > 0 && (
                  <button
                    type="button"
                    id={idBoton("mover", i)}
                    onClick={(evento) => {
                      frenarDobleToque(evento);
                      // Sigue a la foto. La primera no tiene este botón: queda en la segunda.
                      porEnfocar.current = idBoton("mover", Math.max(i - 1, 1));
                      onAdelantar(foto);
                    }}
                    className={BOTON_LIVIANO}
                  >
                    <ArrowUp aria-hidden className="text-texto-suave" />
                    <span>
                      Mover antes<span className="sr-only"> la foto {i + 1}</span>
                    </span>
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {fotos.length < MAXIMO_FOTOS && (
        <div className="relative">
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
            aria-describedby={descripcion}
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
            {subiendo ? "Subiendo…" : "Agregar foto"}
          </label>
        </div>
      )}
      {/* Vacío no ocupa lugar, pero queda para que el lector de pantalla anuncie el cambio. */}
      <p role="status" className="text-sm text-texto-suave empty:sr-only">
        {subiendo ? (
          <span className="sr-only">Subiendo la foto…</span>
        ) : (
          sinGuardar && "Guardá los cambios para que se vea en la tienda."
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
