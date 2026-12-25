type PaginaProps = {
  /** La segunda parte va en letra fina, como en la portada. */
  titulo: { fuerte: string; fino?: string };
  /** Una frase abajo del título. */
  bajada?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Estructura de todas las páginas menos el inicio y la de cada producto: el título siempre en el
 * mismo lugar y del mismo tamaño, y el contenido entre los mismos bordes que el encabezado.
 */
export function Pagina({ titulo, bajada, children }: PaginaProps) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="franja iluminado bg-panel [--foco:62%_60%] [--penumbra:rgb(5_9_24/0.16)] [--techo:var(--panel)]">
        <div className="flex flex-col gap-5 pt-8 pb-9 lg:pt-14 lg:pb-14">
          <h1 className="font-titulo text-[clamp(2.5rem,4.1vw,3.5rem)] leading-[0.98] font-bold tracking-[-0.04em] text-balance [text-box:trim-both_cap_alphabetic]">
            {titulo.fuerte}
            {titulo.fino && (
              <span className="font-light text-texto-suave"> {titulo.fino}</span>
            )}
          </h1>
          {bajada && <p className="max-w-[60ch] text-lg text-balance sm:text-xl">{bajada}</p>}
        </div>
      </header>
      <div className="franja flex-1 bg-estante-hondo">
        <div className="pt-10 pb-20 lg:pt-14 lg:pb-24">{children}</div>
      </div>
    </div>
  );
}
