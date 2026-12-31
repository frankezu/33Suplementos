import { MapPin } from "lucide-react";
import { Fragment } from "react";

/** A dónde lleva cada link de los textos. Null: sin el dato, la frase queda solo en negrita. */
export type Enlaces = Partial<Record<"whatsapp" | "lugar", string | null>>;

type TextoProps = { children: string; enlaces?: Enlaces };

const MARCAS = /(\*\*.+?\*\*|\[.+?\]\((?:whatsapp|lugar)\))/;
const LINK = /^\[(.+)\]\((whatsapp|lugar)\)$/;

/** El ícono avisa que el link abre el mapa. Va pegado a la primera palabra: nunca queda solo. */
function Lugar({ frase }: { frase: string }) {
  const [primera, ...resto] = frase.split(" ");
  return (
    <>
      <span className="whitespace-nowrap">
        <MapPin aria-hidden className="mr-[0.15em] inline-block size-[1em] align-[-0.125em]" />
        {primera}
      </span>
      {resto.length > 0 && ` ${resto.join(" ")}`}
      <span className="sr-only"> (abre Google Maps)</span>
    </>
  );
}

/** Muestra `**esto**` en negrita, y `[esto](whatsapp)` o `[esto](lugar)` subrayado y con su link. */
export function Texto({ children, enlaces = {} }: TextoProps) {
  return children.split(MARCAS).map((parte, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{parte}</Fragment>;

    const [, frase, destino] = LINK.exec(parte) ?? [];
    const href = destino && enlaces[destino as keyof Enlaces];
    if (!href) {
      return (
        <strong key={i} className="font-bold">
          {frase ?? parte.slice(2, -2)}
        </strong>
      );
    }
    return (
      <a
        key={i}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-sm font-bold underline underline-offset-4 outline-offset-2 outline-current hover:decoration-2 focus-visible:outline-2"
      >
        {destino === "lugar" ? <Lugar frase={frase} /> : frase}
      </a>
    );
  });
}
