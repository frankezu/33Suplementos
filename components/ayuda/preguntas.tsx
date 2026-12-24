import { ChevronDown } from "lucide-react";
import { type Enlaces, Texto } from "@/components/ayuda/texto";

type PreguntasProps = {
  preguntas: { pregunta: string; respuesta: string }[];
  enlaces?: Enlaces;
};

/** Una fila por pregunta, del mismo ancho y con el mismo relieve que las de productos. */
export function Preguntas({ preguntas, enlaces }: PreguntasProps) {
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
          <p className="px-5 pb-6 sm:px-8">
            <Texto enlaces={enlaces}>{respuesta}</Texto>
          </p>
        </details>
      ))}
    </div>
  );
}
