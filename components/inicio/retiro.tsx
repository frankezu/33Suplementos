import { MapPin } from "lucide-react";
import { IconoWhatsApp } from "@/components/whatsapp/icono";

type RetiroProps = {
  lugar: string;
  direccion: string;
  /** Null si no hay dirección cargada. */
  linkMapa: string | null;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
};

/** Dónde se retira y a quién preguntarle. Lo que no está cargado no aparece. */
export function Retiro({ lugar, direccion, linkMapa, linkWhatsApp }: RetiroProps) {
  const hayLugar = Boolean(lugar || direccion);
  if (!hayLugar && !linkWhatsApp) return null;
  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-0">
      {hayLugar && (
        <Bloque
          fino="Retirás en"
          fuerte={lugar || direccion}
          texto={lugar ? direccion : ""}
          href={linkMapa}
          boton={
            <>
              <MapPin aria-hidden /> Ver en Google Maps
            </>
          }
          classNameBoton="bg-texto hover:bg-nicho"
        />
      )}
      {linkWhatsApp && (
        <Bloque
          fino="¿No sabés"
          fuerte="cuál llevar?"
          texto="Mandanos un WhatsApp y te damos una mano, sin vueltas."
          href={linkWhatsApp}
          boton={
            <>
              <IconoWhatsApp /> Escribinos
            </>
          }
          classNameBoton="bg-whatsapp hover:bg-whatsapp/90"
        />
      )}
    </div>
  );
}

type BloqueProps = {
  fino: string;
  fuerte: string;
  texto: string;
  /** Null: sin botón. */
  href: string | null;
  boton: React.ReactNode;
  classNameBoton: string;
};

/** Los dos bloques tienen las mismas líneas, así el texto y el botón quedan a la misma altura. */
function Bloque({ fino, fuerte, texto, href, boton, classNameBoton }: BloqueProps) {
  return (
    <section className="flex flex-col items-start border-texto-suave/30 not-first:border-t not-first:pt-12 lg:not-first:border-t-0 lg:not-first:border-l lg:not-first:pt-0 lg:not-first:pl-14">
      <h2 className="font-titulo text-[clamp(1.8rem,3.4vw,2.75rem)] leading-[1.1] tracking-tight">
        <span className="block font-light text-texto-suave">{fino}</span>{" "}
        <span className="block font-bold">{fuerte}</span>
      </h2>
      {texto && <p className="mt-4 text-lg">{texto}</p>}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-lg px-8 text-lg font-bold text-fondo shadow-boton outline-none focus-visible:ring-3 focus-visible:ring-texto-suave sm:w-fit [&_svg]:size-5 ${classNameBoton}`}
        >
          {boton}
        </a>
      )}
    </section>
  );
}
