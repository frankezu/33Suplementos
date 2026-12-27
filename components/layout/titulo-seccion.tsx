import Link from "next/link";

type TituloSeccionProps = {
  fuerte: string;
  /** Sigue en letra fina, como en la portada. */
  fino?: string;
  link?: { texto: string; href: string };
  /** Para un título dentro de una página, que ya tiene uno más grande. */
  chico?: boolean;
};

export function TituloSeccion({ fuerte, fino, link, chico = false }: TituloSeccionProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2
        className={`font-marca leading-[1.12] font-bold tracking-marca ${chico ? "text-[clamp(1.4rem,2.1vw,1.8rem)]" : "text-[clamp(1.65rem,3.5vw,2.8rem)]"}`}
      >
        {fuerte}
        {fino && <span className="font-light text-acento"> {fino}</span>}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="flex h-11 items-center rounded-lg text-sm text-texto-suave underline underline-offset-4 outline-none hover:text-texto focus-visible:ring-3 focus-visible:ring-texto-suave sm:text-base"
        >
          {link.texto}
        </Link>
      )}
    </div>
  );
}
