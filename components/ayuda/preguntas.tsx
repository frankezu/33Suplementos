import { ChevronDown } from "lucide-react";

type PreguntasProps = { preguntas: { pregunta: string; respuesta: string }[] };

export function Preguntas({ preguntas }: PreguntasProps) {
  return (
    <div className="max-w-3xl divide-y border-y">
      {preguntas.map(({ pregunta, respuesta }) => (
        <details key={pregunta} className="group">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-texto-suave [&::-webkit-details-marker]:hidden">
            {pregunta}
            <ChevronDown
              aria-hidden
              className="size-5 shrink-0 text-texto-suave transition-transform group-open:rotate-180 motion-reduce:transition-none"
            />
          </summary>
          <p className="pr-9 pb-4 text-texto/80">{respuesta}</p>
        </details>
      ))}
    </div>
  );
}
