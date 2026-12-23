import Link from "next/link";

type TituloSeccionProps = {
  fuerte: string;
  /** Sigue en letra fina, como en el nombre de la tienda. */
  fino?: string;
  link?: { texto: string; href: string };
};

export function TituloSeccion({ fuerte, fino, link }: TituloSeccionProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
      <h2 className="font-titulo text-[clamp(2.1rem,4.4vw,3.5rem)] leading-none font-bold tracking-tight">
        {fuerte}
        {fino && <span className="font-light text-texto-suave"> {fino}</span>}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="flex h-11 items-center rounded-lg text-texto-suave underline underline-offset-4 outline-none hover:text-texto focus-visible:ring-3 focus-visible:ring-texto-suave"
        >
          {link.texto}
        </Link>
      )}
    </div>
  );
}
