import Link from "next/link";

type TituloSeccionProps = {
  fuerte: string;
  /** Sigue en letra fina, como en el nombre de la tienda. */
  fino?: string;
  link?: { texto: string; href: string };
  /** Para un título dentro de una página, que ya tiene uno más grande. */
  chico?: boolean;
};

export function TituloSeccion({ fuerte, fino, link, chico = false }: TituloSeccionProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h2
        className={`font-titulo leading-none font-bold tracking-tight ${chico ? "text-[clamp(1.75rem,2.6vw,2.25rem)]" : "text-[clamp(2.1rem,4.4vw,3.5rem)]"}`}
      >
        {fuerte}
        {fino && <span className="font-light text-texto-suave"> {fino}</span>}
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
