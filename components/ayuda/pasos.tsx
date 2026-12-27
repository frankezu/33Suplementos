import type { Momento } from "@/lib/ayuda";

type PasosProps = { momentos: Momento[] };

/**
 * Un panel por día, del claro al oscuro: se ve de un vistazo qué se hace hoy y qué queda
 * para mañana. Cada panel ocupa según la cantidad de pasos que tiene.
 */
export function Pasos({ momentos }: PasosProps) {
  // La numeración sigue de un día al otro.
  const desde = momentos.map((_, i) =>
    momentos.slice(0, i).reduce((suma, m) => suma + m.pasos.length, 1),
  );
  return (
    <div className="flex flex-col shadow-panel lg:flex-row">
      {momentos.map(({ cuando, pasos }, i) => (
        <section
          key={cuando}
          style={{ flexGrow: pasos.length }}
          className="relative papel basis-0 px-5 pt-6 pb-8 not-last:z-10 not-last:shadow-panel last:placa sm:px-8 lg:px-6 lg:pt-8 xl:px-8 lg:pb-9"
        >
          <div className="relative z-20 flex items-center gap-8">
            <h3 className="font-marca text-[2.4rem] leading-[1.12] font-bold tracking-marca lg:text-[3.6rem]">
              {cuando}
            </h3>
            {i < momentos.length - 1 && <Flecha />}
          </div>
          <ol
            start={desde[i]}
            className="mt-6 grid gap-5 lg:mt-8 lg:auto-cols-fr lg:grid-flow-col lg:gap-5 xl:gap-8"
          >
            {pasos.map(({ titulo, texto }, j) => (
              <li key={titulo} className="border-t-2 border-current pt-4">
                <h4 className="font-marca text-[1rem] leading-tight font-bold tracking-marca lg:text-[0.9rem] xl:text-[1rem]">
                  {desde[i] + j}. {titulo}
                </h4>
                <p className="mt-1.5 lg:text-sm xl:text-base">
                  {texto[0]} <span className="block">{texto[1]}</span>
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** En computadora, une un día con el siguiente. En celular van uno abajo del otro. */
function Flecha() {
  return (
    <span aria-hidden className="mt-2 hidden flex-1 items-center text-texto-suave lg:flex">
      <span className="h-[7px] flex-1 bg-current" />
      <svg viewBox="0 0 24 32" fill="none" stroke="currentColor" strokeWidth="7" className="-ml-5 h-9">
        <path d="M4 3l14 13L4 29" />
      </svg>
    </span>
  );
}
