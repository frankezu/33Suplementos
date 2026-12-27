import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Textos = {
  id: string;
  etiqueta: React.ReactNode;
  /** Mensaje de error de este campo. */
  error?: string;
  /** Texto corto que explica qué va en el campo. */
  ayuda?: string;
};

type CampoProps = Omit<React.ComponentProps<typeof Input>, "className" | "aria-describedby"> &
  Textos & { className?: string };

const CLASES =
  "h-12 border-campo bg-fondo/40 px-3.5 placeholder:text-texto-suave/70 focus-visible:border-texto-suave focus-visible:ring-texto-suave/50 md:text-base aria-invalid:border-destructive dark:bg-fondo/40 dark:aria-invalid:border-destructive";

/** Para `<select>` y `<textarea>`: lo de `Campo` más lo que a un `Input` le viene puesto. */
export const CLASES_CAMPO_SUELTO = cn(
  "w-full min-w-0 rounded-lg border text-base outline-none focus-visible:ring-3 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
  CLASES,
);

/** Los atributos que atan un control con su ayuda y su error. */
export function describirCampo({ id, ayuda, error }: Omit<Textos, "etiqueta">) {
  const descripcion = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(" ");
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": descripcion || undefined,
  };
}

/** La etiqueta, la ayuda y el error alrededor de un control. */
export function MarcoCampo({
  id,
  etiqueta,
  error,
  ayuda,
  children,
}: Textos & { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{etiqueta}</Label>
      {children}
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-sm text-texto-suave">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Un campo con su etiqueta y, si hace falta, su ayuda y su error. La letra de 16 px evita el zoom del iPhone. */
export function Campo({ etiqueta, error, ayuda, className, ...props }: CampoProps) {
  const { id } = props;
  return (
    <MarcoCampo id={id} etiqueta={etiqueta} error={error} ayuda={ayuda}>
      <Input {...describirCampo({ id, ayuda, error })} {...props} className={cn(CLASES, className)} />
    </MarcoCampo>
  );
}
