import { LogosPortada } from "@/components/inicio/logos-portada";
import { BotonLink } from "@/components/layout/boton-link";
import { Alfombra } from "@/components/marca/alfombra";
import { Cubo } from "@/components/marca/cubo";
import type { Marca } from "@/lib/marcas";

type PortadaProps = {
  titulo: { fuerte: string; fino: string };
  marcas: Marca[];
  texto: string;
  boton: { texto: string; href: string };
};

/** Bloque principal del inicio: el mensaje con las marcas, un botón y el logo en grande. */
export function Portada({ titulo, marcas, texto, boton }: PortadaProps) {
  return (
    <section className="relative isolate franja iluminado overflow-clip bg-panel [--foco:50%_78%] [--techo:var(--panel)] lg:[--foco:72%_52%]">
      <div className="grid gap-x-10 gap-y-9 pt-8 pb-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:py-20">
        <div className="flex flex-col gap-6 lg:justify-center lg:gap-6.5">
          {/* El margen recorta el aire del renglón, a la altura de la mayúscula. Va en em y no con
              text-box, que mide la letra cargada: el título saltaba al llegar Unbounded. */}
          <h1 className="-my-[0.175em] font-marca text-[clamp(1.4rem,7.15vw,2.5rem)] leading-[1.1] font-bold tracking-marca text-balance">
            {titulo.fuerte}{" "}
            <span className="block font-light text-acento">{titulo.fino}</span>
          </h1>
          <LogosPortada marcas={marcas} />
          <p className="text-lg text-balance sm:text-xl">{texto}</p>
          <BotonLink href={boton.href}>{boton.texto}</BotonLink>
        </div>
        <div className="relative mx-auto w-[66%] max-w-[20.625rem] lg:w-[20.625rem] lg:self-center">
          <Alfombra donde="portada" />
          <Cubo className="w-full drop-shadow-letra" />
        </div>
      </div>
    </section>
  );
}
