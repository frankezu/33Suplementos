import { MapPin } from "lucide-react";
import { CLASES_REPISA, CLASES_WHATSAPP } from "@/components/layout/boton-link";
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
          classNameBoton={CLASES_REPISA}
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
          classNameBoton={CLASES_WHATSAPP}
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
      <h2 className="font-marca text-[clamp(1.45rem,2.7vw,2.2rem)] leading-[1.12] tracking-marca">
        <span className="block font-light text-acento">{fino}</span>{" "}
        <span className="block font-bold">{fuerte}</span>
      </h2>
      {texto && <p className="mt-4 text-lg text-pretty">{texto}</p>}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-7 ${classNameBoton}`}
        >
          {boton}
        </a>
      )}
    </section>
  );
}
