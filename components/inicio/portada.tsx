import Link from "next/link";

type PortadaProps = {
  titulo: string;
  texto: string;
  /** Mensaje aparte, más destacado. Null si no hay. */
  beneficio: string | null;
  boton: { texto: string; href: string };
};

/** Bloque principal del inicio: un mensaje y un solo botón. */
export function Portada({ titulo, texto, beneficio, boton }: PortadaProps) {
  return (
    // La sombra recortada estira el fondo a todo el ancho sin generar scroll horizontal.
    <section className="relative isolate -mt-6 flex min-h-[62svh] flex-col justify-center gap-6 bg-panel py-16 shadow-[0_0_0_100vmax_var(--panel)] [clip-path:inset(0_-100vmax)] sm:gap-8">
      <span
        aria-hidden
        className="pointer-events-none absolute right-0 -bottom-[0.06em] -z-10 font-titulo text-[clamp(8rem,26vw,24rem)] leading-[0.8] font-bold tracking-tighter text-texto/20 select-none"
      >
        33<span className="font-light text-texto-suave/30">S</span>
      </span>
      <h1 className="max-w-5xl font-titulo text-[clamp(1.75rem,9.4vw,6rem)] leading-[0.95] font-bold tracking-tighter text-balance">
        {titulo}
      </h1>
      <div className="flex flex-col gap-3 text-lg sm:text-xl">
        <p className="text-balance text-texto-suave">{texto}</p>
        {beneficio && <p className="font-bold">{beneficio}</p>}
      </div>
      <Link
        href={boton.href}
        className="flex h-14 w-full items-center justify-center rounded-lg bg-texto px-10 text-lg font-bold text-fondo outline-none hover:bg-texto/90 focus-visible:ring-3 focus-visible:ring-texto-suave sm:w-fit"
      >
        {boton.texto}
      </Link>
    </section>
  );
}
