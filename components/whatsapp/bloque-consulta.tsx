import { CLASES_WHATSAPP_LARGO } from "@/components/layout/boton-link";
import { IconoWhatsApp } from "./icono";

type BloqueConsultaProps = {
  /** La primera parte, si hay, va en letra fina, como en el inicio. */
  titulo: { fino?: string; fuerte: string };
  texto: string;
  /** Null si la tienda no tiene WhatsApp cargado: sin botón. */
  href: string | null;
};

/** Para cuando en la página no está lo que se busca: se pregunta por WhatsApp. */
export function BloqueConsulta({ titulo, texto, href }: BloqueConsultaProps) {
  return (
    <section className="placa flex flex-col items-start gap-4 px-5 py-7 shadow-panel sm:px-8 lg:py-8">
      <h2 className="font-marca text-[clamp(1.4rem,2.1vw,1.8rem)] leading-[1.12] font-bold tracking-marca text-balance">
        {titulo.fino && <span className="font-light text-acento">{titulo.fino} </span>}
        {titulo.fuerte}
      </h2>
      <p className="text-lg">{texto}</p>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-2 ${CLASES_WHATSAPP_LARGO}`}
        >
          <IconoWhatsApp /> Escribinos por WhatsApp
        </a>
      )}
    </section>
  );
}
