import { Eye, EyeOff, Layers, Trash2 } from "lucide-react";
import { BOTON_CANCELAR } from "@/components/admin/clases";
import { TituloBloque } from "@/components/admin/titulo-bloque";
import { frenarDobleToque } from "@/components/carrito/frenar-doble-toque";
import { FOCO } from "@/components/layout/foco";
import { Campo } from "@/components/ui/campo";
import type { CampoOpcion, OpcionEnForm } from "@/lib/admin/formulario";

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
        className="size-6 accent-pagado scheme-dark outline-none focus-visible:ring-3 focus-visible:ring-texto-suave"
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
    <section aria-label={titulo} className="flex flex-col gap-4 bg-estante p-4 shadow-panel">
      <TituloBloque Icono={Layers} color="bg-luz text-texto">
        {titulo}
      </TituloBloque>
      {foto}
      {campo("sabor", "Sabor")}
      {campo("tamano", "Tamaño", { ayuda: "Por ejemplo, 1 kg." })}
      {campo("precio", "Precio", { inputMode: "numeric" })}
      {campo("precioOferta", "Oferta", { inputMode: "numeric", ayuda: "Puede quedar vacía." })}
      {campo("gramos", "Contenido neto en gramos", { inputMode: "numeric", ayuda: "1 kg = 1000." })}
      {opcion.id === null ? (
        campo("stock", "Stock", { inputMode: "numeric" })
      ) : (
        <p className="flex flex-wrap items-center gap-x-3">
          <span className={opcion.stockGuardado === 0 ? "font-bold text-cancelado-claro" : undefined}>
            Stock: {opcion.stockGuardado}
          </span>
          {/* En otra pestaña: en esta se perdería lo que está sin guardar. */}
          <a
            href="/admin/productos"
            target="_blank"
            className={`flex h-11 items-center underline underline-offset-4 ${FOCO}`}
          >
            Cambiarlo en la lista<span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </p>
      )}
      <Casilla marcada={opcion.activo} onCambiar={(activo) => onCambiar({ activo })} />
      {onSacar && (
        <button
          type="button"
          onClick={(evento) => {
            // Al sacarla, lo de abajo sube hasta el dedo.
            frenarDobleToque(evento);
            onSacar();
          }}
          className={BOTON_CANCELAR}
        >
          <Trash2 aria-hidden />
          Eliminar opción
        </button>
      )}
    </section>
  );
}
