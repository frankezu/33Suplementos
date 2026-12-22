type PasosProps = { pasos: { titulo: string; texto: string }[] };

export function Pasos({ pasos }: PasosProps) {
  return (
    <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
      {pasos.map(({ titulo, texto }, i) => (
        <li key={titulo} className="flex gap-4 lg:flex-col lg:gap-2">
          <span aria-hidden className="w-6 shrink-0 font-titulo text-3xl leading-none font-bold text-texto-suave">
            {i + 1}
          </span>
          <div>
            <h3 className="font-titulo text-lg font-bold">{titulo}</h3>
            <p className="text-texto/80">{texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
