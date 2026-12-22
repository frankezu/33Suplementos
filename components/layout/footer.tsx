import { Wordmark } from "@/components/marca/wordmark";

type FooterProps = {
  direccionRetiro: string;
  horarioRetiro: string;
  /** Null si no hay dirección cargada. */
  linkMapa: string | null;
  /** Null si la tienda no tiene WhatsApp cargado. */
  linkWhatsApp: string | null;
};

function LinkExterno({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-11 items-center text-texto-suave underline"
    >
      {children}
    </a>
  );
}

export function Footer({ direccionRetiro, horarioRetiro, linkMapa, linkWhatsApp }: FooterProps) {
  return (
    <footer className="border-t">
      {/* El espacio de abajo deja lugar al botón flotante de WhatsApp. */}
      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-8 pb-24 text-sm sm:grid-cols-3">
        <Wordmark className="text-xl" />
        {(direccionRetiro || horarioRetiro) && (
          <section>
            <h2 className="mb-1 font-titulo font-bold">Retiro en el gimnasio</h2>
            <p className="text-texto-suave">{direccionRetiro}</p>
            <p className="text-texto-suave">{horarioRetiro}</p>
            {linkMapa && <LinkExterno href={linkMapa}>Ver en Google Maps</LinkExterno>}
          </section>
        )}
        {linkWhatsApp && (
          <section>
            <h2 className="font-titulo font-bold">Contacto</h2>
            <LinkExterno href={linkWhatsApp}>Escribinos por WhatsApp</LinkExterno>
          </section>
        )}
      </div>
    </footer>
  );
}
