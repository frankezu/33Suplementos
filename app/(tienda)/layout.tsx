import { Footer } from "@/components/layout/footer";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { linkCorreo, linkTelefono, textoTelefono } from "@/lib/contacto";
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
  const linkConsulta = config && linkWhatsApp(config.whatsappTienda, textoConsulta());
  const categorias = agruparPorCategoria(variantes ?? []).map(({ nombre, ancla }) => ({
    nombre,
    href: `/productos#${ancla}`,
  }));

  return (
    <>
      <Encabezado categorias={categorias} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4">{children}</main>
      <Footer
        direccionRetiro={config?.direccionRetiro ?? ""}
        lugarRetiro={config?.lugarRetiro ?? ""}
        linkMapa={linkMaps(config?.direccionRetiro ?? "", config?.linkMapa)}
        linkWhatsApp={linkConsulta}
        linkInstagram={linkInstagram(config?.instagram ?? "")}
        telefono={textoTelefono(config?.whatsappTienda ?? "")}
        linkTelefono={linkTelefono(config?.whatsappTienda ?? "")}
        correo={config?.correoContacto ?? ""}
        linkCorreo={linkCorreo(config?.correoContacto ?? "")}
        anio={new Date().getFullYear()}
      />
      {linkConsulta && <Flotante href={linkConsulta} />}
    </>
  );
}
