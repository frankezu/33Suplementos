import type { Metadata } from "next";
import { Preguntas } from "@/components/ayuda/preguntas";
import { Pagina } from "@/components/layout/pagina";
import { preguntasFrecuentes } from "@/lib/ayuda";
import { getConfig } from "@/lib/catalogo";
import { linkMaps } from "@/lib/maps";
import { linkWhatsApp, textoConsulta } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description: "Cómo pagar, dónde retirar y cuándo está lista tu compra.",
};
export const revalidate = 300;

export default async function PreguntasFrecuentes() {
  const config = await getConfig();
  return (
    <Pagina titulo={{ fuerte: "Preguntas", fino: "frecuentes" }}>
      <Preguntas
        preguntas={preguntasFrecuentes(config)}
        enlaces={{
          whatsapp: linkWhatsApp(config.whatsappTienda, textoConsulta()),
          lugar: linkMaps(config.direccionRetiro, config.linkMapa),
        }}
      />
    </Pagina>
  );
}
