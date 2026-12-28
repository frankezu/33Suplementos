import { Eye, EyeOff, Trash2 } from "lucide-react";
import { BOTON_CANCELAR, TARJETA } from "@/components/admin/clases";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { FOCO } from "@/components/layout/foco";
import { Campo } from "@/components/ui/campo";
import type { CampoOpcion, OpcionEnForm } from "@/lib/admin/formulario";
import { cn } from "@/lib/utils";

export function Casilla({
  marcada,
  onCambiar,
}: {
  marcada: boolean;
  onCambiar: (marcada: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 self-start">
      <input
        type="checkbox"
        checked={marcada}
        onChange={(e) => onCambiar(e.target.checked)}
        className="size-6 accent-pagado outline-none focus-visible:ring-3 focus-visible:ring-texto-suave"
      />
      Se ve en la tienda
      {marcada ? (
        <Eye aria-hidden className="size-5 text-pagado" />
      ) : (
        <EyeOff aria-hidden className="size-5 text-pendiente" />
      )}
    </label>
  );
}

type OpcionProps = {
  opcion: OpcionEnForm;
  numero: number;
  errores: Partial<Record<CampoOpcion, string>>;
  /** El campo de la foto de la opción. */
  foto: React.ReactNode;
  onCambiar: (cambios: Partial<OpcionEnForm>) => void;
  /** Solo las que todavía no se guardaron. */
  onSacar?: () => void;
};

/** Dos campos, uno al lado del otro; si no entran, uno por renglón. */
function Par({ children }: { children: React.ReactNode }) {
  return (
    // Cada campo reparte sus partes en su columna: así la etiqueta, el recuadro, la ayuda y el
    // error quedan a la misma altura en los dos, aunque a uno le falte algo u ocupe más.
    <div className="flex flex-col gap-4 min-[360px]:grid min-[360px]:grid-flow-row-dense min-[360px]:grid-cols-2 min-[360px]:gap-x-3 min-[360px]:gap-y-2 min-[360px]:*:contents min-[360px]:*:first:*:col-start-1 min-[360px]:*:last:*:col-start-2 min-[360px]:[&_label]:self-end">
      {children}
    </div>
  );
}

export function Opcion({ opcion, numero, errores, foto, onCambiar, onSacar }: OpcionProps) {
  const { clave } = opcion;
  const nombre = [opcion.sabor.trim(), opcion.tamano.trim()].filter(Boolean).join(" · ");
  const titulo = `Opción ${numero}${nombre && `: ${nombre}`}`;

  const campo = (
    nombreCampo: Exclude<CampoOpcion, "imagen">,
    etiqueta: string,
    props: { inputMode?: "numeric"; ayuda?: string } = {},
  ) => (
    <Campo
      id={`${clave}-${nombreCampo}`}
      etiqueta={etiqueta}
      autoComplete="off"
      value={opcion[nombreCampo]}
      onChange={(e) => onCambiar({ [nombreCampo]: e.target.value })}
      error={errores[nombreCampo]}
      {...props}
    />
  );

  return (
    <section aria-label={titulo} className={TARJETA}>
      {/* La franja, del color del borde, la distingue de la tarjeta del producto. */}
      <h3 className="-mx-4 -mt-4 bg-tarjeta px-4 py-3 font-titulo font-bold wrap-break-word">
        {titulo}
      </h3>
      {foto}
      <Par>
        {campo("sabor", "Sabor")}
        {campo("tamano", "Tamaño", { ayuda: "Por ejemplo, 1 kg." })}
      </Par>
      <Par>
        {campo("precio", "Precio", { inputMode: "numeric" })}
        {campo("precioOferta", "Oferta (opcional)", { inputMode: "numeric" })}
      </Par>
      <Par>
        {campo("gramos", "Contenido neto (g)", { inputMode: "numeric", ayuda: "1 kg = 1000." })}
        {opcion.id === null ? (
          campo("stock", "Stock", { inputMode: "numeric" })
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-sm leading-none font-medium">Stock</p>
            <p
              className={cn(
                "flex h-12 items-center text-lg font-bold",
                opcion.stockGuardado === 0 && "text-cancelado-claro",
              )}
            >
              {opcion.stockGuardado}
            </p>
            {/* En otra pestaña: en esta se perdería lo que está sin guardar. El margen lo alinea con la
                ayuda de al lado. */}
            <a
              href="/admin/productos"
              target="_blank"
              className={`-my-3 flex min-h-11 w-fit items-center text-sm underline underline-offset-4 ${FOCO}`}
            >
              Cambiarlo en la lista<span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          </div>
        )}
      </Par>
      <Casilla marcada={opcion.activo} onCambiar={(activo) => onCambiar({ activo })} />
      {onSacar && (
        <button
          type="button"
          onClick={(evento) => {
            // Al sacarla, lo de abajo sube hasta el dedo.
            frenarDobleToque(evento);
            onSacar();
          }}
          // El margen deja el ícono alineado con lo de arriba.
          className={cn(BOTON_CANCELAR, "-ml-2")}
        >
          <Trash2 aria-hidden />
          Eliminar opción
        </button>
      )}
    </section>
  );
}
