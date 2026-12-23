import { BotonLink } from "@/components/layout/boton-link";
import { Sigla } from "@/components/marca/sigla";

type PortadaProps = {
  titulo: { fuerte: string; fino: string };
  texto: string;
  /** Mensaje aparte, en una franja finita abajo. Null si no hay. */
  beneficio: string | null;
  boton: { texto: string; href: string };
};

/** Bloque principal del inicio: el mensaje, un botón y la sigla en grande. */
export function Portada({ titulo, texto, beneficio, boton }: PortadaProps) {
  return (
    <div>
      <section className="franja iluminado overflow-clip bg-panel [--foco:50%_78%] [--techo:var(--panel)] lg:[--foco:72%_52%]">
        {/* En computadora, el 33S va de la altura del título a la del botón. */}
        <div className="grid gap-x-10 gap-y-9 pt-8 pb-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:py-20">
          <div className="flex flex-col gap-6 lg:justify-between lg:gap-4">
            <h1 className="font-titulo text-[clamp(2.5rem,4.1vw,3.5rem)] leading-[0.98] font-bold tracking-[-0.04em] text-balance [text-box:trim-both_cap_alphabetic]">
              {titulo.fuerte}{" "}
              <span className="block font-light text-texto-suave">{titulo.fino}</span>
            </h1>
            <p className="text-lg text-balance sm:text-xl">{texto}</p>
            <BotonLink href={boton.href}>{boton.texto}</BotonLink>
          </div>
          <Sigla
            className="-ml-[0.032em] block drop-shadow-letra text-[clamp(9rem,57vw,21rem)] text-texto lg:mr-[0.029em] lg:ml-0 lg:text-[clamp(15rem,25.5vw,22rem)]"
            classNameS="text-texto-suave"
          />
        </div>
      </section>
      {beneficio && (
        <p className="franja relative z-10 border-t border-adorno bg-estante py-2.5 text-sm font-medium text-texto-suave sm:text-base">
          {beneficio}
        </p>
      )}
    </div>
  );
}
