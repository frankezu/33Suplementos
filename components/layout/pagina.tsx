import { Alfombra } from "@/components/marca/alfombra";
import { cn } from "@/lib/utils";

type PaginaProps = {
  /** La segunda parte va en letra fina, como en la portada. */
  titulo: { fuerte: string; fino?: string };
  /** Una frase abajo del título. */
  bajada?: React.ReactNode;
  /**
   * Para páginas entre las que se pasa con botones: en el celular, el título y la bajada ocupan dos
   * renglones en todas, y los botones de abajo no se corren.
   */
  dosRenglones?: boolean;
  children: React.ReactNode;
};

/**
 * Estructura de todas las páginas menos el inicio y la de cada producto: el título siempre en el
 * mismo lugar y del mismo tamaño, y el contenido entre los mismos bordes que el encabezado.
 */
export function Pagina({ titulo, bajada, dosRenglones, children }: PaginaProps) {
  // Más ancho, "la creatina" entra en uno; más angosto, "la proteína en polvo" pide tres.
  const ancho = dosRenglones && "max-[32rem]:max-w-[19.5rem]";
  return (
    <div className="flex flex-1 flex-col">
      <header className="relative isolate franja iluminado overflow-clip bg-panel [--foco:62%_60%] [--fuerza:58%] [--sombra-x:19rem] [--sombra-y:9rem] [--techo:var(--panel)] lg:[--fuerza:82%] lg:[--sombra-x:38rem] lg:[--sombra-y:15rem]">
        <Alfombra donde="titulo" />
        <div className="flex flex-col gap-5 pt-8 pb-9 lg:pt-14 lg:pb-14">
          {/* El margen, como en la portada. */}
          <h1 className={cn("-my-[0.185em] font-marca text-[clamp(1.85rem,3.05vw,2.6rem)] leading-[1.12] font-bold tracking-marca text-balance", ancho)}>
            {titulo.fuerte}
            {titulo.fino && (
              <span className="font-light text-acento"> {titulo.fino}</span>
            )}
          </h1>
          {bajada && (
            <p className={cn("max-w-[60ch] text-lg text-balance sm:text-xl", ancho)}>{bajada}</p>
          )}
        </div>
      </header>
      <div className="franja claro flex-1">
        <div className="pt-10 pb-20 lg:pt-14 lg:pb-24">{children}</div>
      </div>
    </div>
  );
}
