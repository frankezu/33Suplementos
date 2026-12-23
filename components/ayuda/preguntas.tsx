import { ChevronDown } from "lucide-react";

type PreguntasProps = { preguntas: { pregunta: string; respuesta: string }[] };

/** Una fila por pregunta, del mismo ancho y con el mismo relieve que las de productos. */
export function Preguntas({ preguntas }: PreguntasProps) {
  return (
    <div className="flex flex-col gap-3">
      {preguntas.map(({ pregunta, respuesta }) => (
        <details key={pregunta} className="group papel shadow-fila">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 px-5 py-4 font-titulo text-xl leading-tight font-bold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-texto-suave sm:px-8 [&::-webkit-details-marker]:hidden">
            {pregunta}
            <ChevronDown
              aria-hidden
              className="size-6 shrink-0 text-accion transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <p className="max-w-[70ch] px-5 pb-6 text-pretty sm:px-8">{respuesta}</p>
        </details>
      ))}
    </div>
  );
}
