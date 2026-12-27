import { CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type FilaGuardarProps = {
  /** Se escribió algo que todavía no se guardó. */
  sinGuardar: boolean;
  /** Recién se guardó y no se tocó nada más. */
  guardado: boolean;
  /** Otra cosa para decir en ese lugar. */
  nota?: string | null;
  className?: string;
  /** El botón de guardar. */
  children: React.ReactNode;
};

/** El botón de guardar y, al lado, cómo está lo escrito. El texto cambia y el botón no se corre. */
export function FilaGuardar({ sinGuardar, guardado, nota, className, children }: FilaGuardarProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 [&>button]:w-48 [&>button]:shrink-0 [&>button]:px-1 [&>p]:min-h-11",
        className,
      )}
    >
      {children}
      {/* Al lector de pantalla se lo dice el aviso completo, que está en la página. */}
      {sinGuardar || nota ? (
        <p className="flex min-w-0 items-center text-sm text-texto-suave">
          {sinGuardar ? "Cambios sin guardar" : nota}
        </p>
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

/**
 * La misma fila, fija abajo mientras se ve el formulario: va al final, adentro de él. Con poca
 * altura, como en un teléfono acostado, no queda fija: con el encabezado taparía media pantalla. En
 * `globals.css`, la clase `barra-guardar` hace que un campo con el foco no quede tapado por ella.
 */
export function BarraGuardar(props: Omit<FilaGuardarProps, "nota" | "className">) {
  return (
    <FilaGuardar
      {...props}
      className="barra-guardar sticky bottom-0 -mx-4 border-t border-tarjeta bg-fondo px-4 py-3 [@media(max-height:30rem)]:static"
    />
  );
}
