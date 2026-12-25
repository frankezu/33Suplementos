import { CLASES_BOTON } from "@/components/layout/boton-link";
import { cn } from "@/lib/utils";
import { IconoWhatsApp } from "./icono";

type BloqueConsultaProps = {
  titulo: string;
  texto: string;
  /** Null si la tienda no tiene WhatsApp cargado: sin botón. */
  href: string | null;
};

/** Para cuando en la página no está lo que se busca: se pregunta por WhatsApp. */
export function BloqueConsulta({ titulo, texto, href }: BloqueConsultaProps) {
  return (
    <section className="placa flex flex-col items-start gap-4 px-5 py-7 shadow-panel sm:px-8 lg:py-8">
      <h2 className="font-titulo text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.1] font-bold tracking-tight text-balance">
        {titulo}
      </h2>
      <p className="text-lg">{texto}</p>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            CLASES_BOTON,
            "mt-2 bg-whatsapp px-4 hover:bg-whatsapp/90 sm:px-10 [&_svg]:size-5",
          )}
        >
          <IconoWhatsApp /> Escribinos por WhatsApp
        </a>
      )}
    </section>
  );
}
