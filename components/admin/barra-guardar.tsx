import { CircleCheck } from "lucide-react";

type BarraGuardarProps = {
  /** Se escribió algo que todavía no se guardó. */
  sinGuardar: boolean;
  /** Recién se guardó y no se tocó nada más. */
  guardado: boolean;
  /** El botón de guardar. */
  children: React.ReactNode;
};

/**
 * Queda fija abajo mientras se ve el formulario: va al final, adentro de él. Con poca altura, como
 * en un teléfono acostado, no queda fija: con el encabezado taparía media pantalla. En
 * `globals.css`, la clase `barra-guardar` hace que un campo con el foco no quede tapado por ella.
 */
export function BarraGuardar({ sinGuardar, guardado, children }: BarraGuardarProps) {
  return (
    // El botón mide siempre lo mismo: el texto cambia y nada se corre.
    <div className="barra-guardar sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-tarjeta bg-fondo px-4 py-3 [@media(max-height:30rem)]:static [&>button]:w-48 [&>button]:shrink-0 [&>button]:px-2">
      {children}
      {/* Al lector de pantalla se lo dice el aviso completo, que está en la página. */}
      {sinGuardar ? (
        <p className="min-w-0 text-sm text-texto-suave">Cambios sin guardar</p>
      ) : (
        guardado && (
          <p className="flex min-w-0 items-center gap-1 text-sm font-bold text-pagado">
            <CircleCheck aria-hidden className="size-4 shrink-0" />
            Guardado
          </p>
        )
      )}
    </div>
  );
}
