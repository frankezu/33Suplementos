import { MapPin, MessageCircle } from "lucide-react";
import { Wordmark } from "@/components/marca/wordmark";

type FooterProps = {
  direccionRetiro: string;
  lugarRetiro: string;
  /** Null si no hay dirección cargada. */
  linkMapa: string | null;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
  /** Null si no hay cuenta de Instagram cargada. */
  linkInstagram: string | null;
};

function LinkExterno({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center gap-2 underline underline-offset-4 [&_svg]:size-5"
    >
      {children}
    </a>
  );
}

function BotonContacto({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 items-center gap-2 rounded-lg border px-4 font-medium hover:bg-panel [&_svg]:size-5"
    >
      {children}
    </a>
  );
}

/** Lucide no trae íconos de marcas. */
function IconoInstagram() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17" cy="7" r="0.5" />
    </svg>
  );
}

export function Footer(p: FooterProps) {
  const { lugarRetiro, direccionRetiro, linkMapa, linkWhatsApp, linkInstagram } = p;
  return (
    <footer className="border-t">
      {/* El espacio de abajo deja lugar al botón flotante de WhatsApp. */}
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-8 pb-24 text-sm sm:grid-cols-3">
        <Wordmark className="text-xl" />
        {(lugarRetiro || direccionRetiro) && (
          <section>
            <h2 className="mb-1 font-titulo font-bold">Retiro en el gimnasio</h2>
            <p className="text-base font-medium">{lugarRetiro}</p>
            <p className="text-texto-suave">{direccionRetiro}</p>
            {linkMapa && (
              <LinkExterno href={linkMapa}>
                <MapPin aria-hidden /> Ver en Google Maps
              </LinkExterno>
            )}
          </section>
        )}
        {(linkWhatsApp || linkInstagram) && (
          <section>
            <h2 className="mb-3 font-titulo font-bold">Contacto</h2>
            <div className="flex flex-wrap gap-3">
              {linkInstagram && (
                <BotonContacto href={linkInstagram}>
                  <IconoInstagram /> Instagram
                </BotonContacto>
              )}
              {linkWhatsApp && (
                <BotonContacto href={linkWhatsApp}>
                  <MessageCircle aria-hidden /> WhatsApp
                </BotonContacto>
              )}
            </div>
          </section>
        )}
      </div>
    </footer>
  );
}
