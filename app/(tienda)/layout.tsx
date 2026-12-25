import { Footer } from "@/components/layout/footer";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { completarNumero, linkCorreo, linkTelefono, textoTelefono } from "@/lib/contacto";
import { linkInstagram } from "@/lib/instagram";
import { linkMaps } from "@/lib/maps";
import { linkWhatsApp, textoConsulta } from "@/lib/whatsapp";
import { Encabezado } from "./encabezado";
import { Flotante } from "./flotante";

export const revalidate = 300;

/** El encabezado y el pie no pueden tirar abajo la tienda: si un dato falla, se omite. */
async function oNull<T>(promesa: Promise<T>): Promise<T | null> {
  try {
    return await promesa;
  } catch (error) {
    console.error("[tienda]", error instanceof Error ? error.message : "error desconocido");
    return null;
  }
}

export default async function TiendaLayout({ children }: { children: React.ReactNode }) {
  const [config, variantes] = await Promise.all([oNull(getConfig()), oNull(getCatalogo())]);
  // Sin config, el de respaldo: que se pueda escribir aunque falle la base.
  const whatsapp = config?.whatsappTienda ?? completarNumero(process.env.WHATSAPP_RESPALDO ?? "");
  const linkConsulta = linkWhatsApp(whatsapp, textoConsulta());
  const categorias = agruparPorCategoria(variantes ?? []).map(({ nombre, ancla }) => ({
    nombre,
    ancla,
  }));

  return (
    <>
      {/* Para teclado y lector de pantalla: aparece solo al recibir el foco. */}
      <a
        href="#contenido"
        className="sr-only rounded-lg bg-texto font-bold text-fondo outline-none focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-40 focus:flex focus:h-11 focus:items-center focus:px-4 focus-visible:ring-3 focus-visible:ring-texto-suave"
      >
        Saltar al contenido
      </a>
      <Encabezado categorias={categorias} descuento={config?.descuentoTransferencia ?? 0} />
      {/* El margen de desplazamiento evita que el encabezado, fijo arriba, tape el título. */}
      <main
        id="contenido"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-6xl flex-1 scroll-mt-36 flex-col px-4 outline-none"
      >
        {children}
      </main>
      <Footer
        direccionRetiro={config?.direccionRetiro ?? ""}
        lugarRetiro={config?.lugarRetiro ?? ""}
        linkMapa={linkMaps(config?.direccionRetiro ?? "", config?.linkMapa)}
        linkWhatsApp={linkConsulta}
        linkInstagram={linkInstagram(config?.instagram ?? "")}
        telefono={textoTelefono(whatsapp)}
        linkTelefono={linkTelefono(whatsapp)}
        correo={config?.correoContacto ?? ""}
        linkCorreo={linkCorreo(config?.correoContacto ?? "")}
        anio={new Date().getFullYear()}
      />
      {linkConsulta && <Flotante href={linkConsulta} />}
    </>
  );
}
