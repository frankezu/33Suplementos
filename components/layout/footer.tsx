import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/marca/wordmark";
import { IconoWhatsApp } from "@/components/whatsapp/icono";
import { LinkInicio } from "./link-inicio";

type FooterProps = {
  direccionRetiro: string;
  lugarRetiro: string;
  /** Null si no hay dirección cargada. */
  linkMapa: string | null;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
  /** Null si no hay cuenta de Instagram cargada. */
  linkInstagram: string | null;
  telefono: string;
  /** Null si no hay teléfono cargado. */
  linkTelefono: string | null;
  correo: string;
  /** Null si no hay correo cargado. */
  linkCorreo: string | null;
  anio: number;
};

const FOCO = "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-texto-suave";

function LinkPagina({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`letra-menu flex min-h-11 w-fit items-center text-[0.8125rem] underline-offset-4 hover:underline lg:min-h-7 ${FOCO}`}
    >
      {children}
    </Link>
  );
}

function LinkExterno({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex h-11 items-center gap-2 underline underline-offset-4 [&_svg]:size-5 ${FOCO}`}
    >
      {children}
    </a>
  );
}

/** Teléfono o correo: abre la app del dispositivo, sin pestaña nueva. */
function DatoContacto({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className={`flex min-h-11 items-center gap-2 break-all underline-offset-4 hover:underline [&_svg]:size-5 [&_svg]:shrink-0 ${FOCO}`}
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
      className={`contorno-boton letra-boton flex h-11 items-center gap-2 px-3.5 text-[0.8125rem] hover:bg-panel [&_svg]:size-5 ${FOCO}`}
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
  const { telefono, linkTelefono, correo, linkCorreo, anio } = p;
  return (
    <footer className="border-t">
      {/* El espacio de abajo deja lugar al botón flotante y a la insignia de Netlify. */}
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-8 pb-36 text-sm sm:grid-cols-3 xl:pb-24">
        <div>
          <LinkInicio
            className={`-mt-3 flex min-h-11 w-fit items-center ${FOCO}`}
          >
            {/* Más chico cuando las tres columnas son angostas. */}
            <Wordmark
              className="gap-2.5"
              cubo="h-9"
              palabra="h-[1.53125rem] sm:max-md:h-[1.1875rem]"
            />
          </LinkInicio>
          <p className="mt-1 mb-3 text-texto-suave">© {anio} Todos los derechos reservados.</p>
          <LinkPagina href="/guia/creatina">Guía de suplementos</LinkPagina>
          <LinkPagina href="/preguntas-frecuentes">Preguntas frecuentes</LinkPagina>
          <LinkPagina href="/sobre-nosotros">Sobre nosotros</LinkPagina>
          <LinkPagina href="/cuenta">Mi cuenta</LinkPagina>
        </div>
        {(lugarRetiro || direccionRetiro) && (
          <section>
            <h2 className="mb-2 text-texto-suave">Punto de retiro</h2>
            <p className="font-marca text-[0.9rem] font-bold tracking-marca">{lugarRetiro}</p>
            <p className="text-texto/80">{direccionRetiro}</p>
            {linkMapa && (
              <LinkExterno href={linkMapa}>
                <MapPin aria-hidden /> Ver en Google Maps
              </LinkExterno>
            )}
          </section>
        )}
        {(linkWhatsApp || linkInstagram || linkTelefono || linkCorreo) && (
          <section>
            <h2 className="text-texto-suave">Contacto</h2>
            {linkTelefono && (
              <DatoContacto href={linkTelefono}>
                <Phone aria-hidden /> {telefono}
              </DatoContacto>
            )}
            {linkCorreo && (
              <DatoContacto href={linkCorreo}>
                <Mail aria-hidden /> {correo}
              </DatoContacto>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              {linkInstagram && (
                <BotonContacto href={linkInstagram}>
                  <IconoInstagram /> Instagram
                </BotonContacto>
              )}
              {linkWhatsApp && (
                <BotonContacto href={linkWhatsApp}>
                  <IconoWhatsApp /> WhatsApp
                </BotonContacto>
              )}
            </div>
          </section>
        )}
      </div>
    </footer>
  );
}
