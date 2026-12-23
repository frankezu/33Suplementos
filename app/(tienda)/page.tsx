import { Pasos } from "@/components/ayuda/pasos";
import { Estantes } from "@/components/inicio/estantes";
import { Portada } from "@/components/inicio/portada";
import { Retiro } from "@/components/inicio/retiro";
import { TituloSeccion } from "@/components/layout/titulo-seccion";
import { PASOS } from "@/lib/ayuda";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { imagenEnvase, tipoEnvase } from "@/lib/catalogo/envase";
import type { Variante } from "@/lib/catalogo/variante";
import { linkMaps } from "@/lib/maps";
import { linkWhatsApp, textoConsulta } from "@/lib/whatsapp";

export const revalidate = 300;

/** Con más, los envases quedan demasiado finitos. */
const MAXIMO_POR_ESTANTE = 9;

/** Para el dibujo de la góndola: primero los potes y después las bolsas, sin mezclar. */
const esBolsa = (v: Variante) => Number(tipoEnvase(v) === "doypack");

export default async function Inicio() {
  const [variantes, config] = await Promise.all([getCatalogo(), getConfig()]);
  const { descuentoTransferencia } = config;

  return (
    <div>
      <Portada
        titulo={{ fuerte: "Las mejores marcas", fino: "del país, en Allen" }}
        texto="Comprá hoy y retirá mañana mismo, así de sencillo."
        beneficio={
          descuentoTransferencia > 0
            ? `${descuentoTransferencia} % de descuento por transferencia`
            : null
        }
        boton={{ texto: "Ver productos", href: "/productos" }}
      />
      {variantes.length > 0 && (
        <section className="franja iluminado bg-estante-hondo [--foco:50%_58%] [--fuerza:46%]">
          <div className="flex flex-col gap-10 pt-16 pb-20 lg:pt-20">
            <TituloSeccion fuerte="Todos" fino="los suplementos" />
            <Estantes
              estantes={agruparPorCategoria(variantes).map((c) => ({
                nombre: c.nombre,
                href: `/productos#${c.ancla}`,
                envases: c.variantes
                  .slice(0, MAXIMO_POR_ESTANTE)
                  .sort((a, b) => esBolsa(a) - esBolsa(b))
                  .map((v, i) => imagenEnvase(v, i)),
              }))}
            />
          </div>
        </section>
      )}
      <section className="franja iluminado bg-fondo [--foco:50%_60%] [--fuerza:34%]">
        <div className="flex flex-col gap-7 py-14 lg:py-20">
          <TituloSeccion
            fuerte="Cómo"
            fino="comprar"
            link={{ texto: "Preguntas frecuentes", href: "/preguntas-frecuentes" }}
          />
          <Pasos momentos={PASOS} />
        </div>
      </section>
      <div className="franja iluminado bg-panel [--foco:28%_40%] [--fuerza:48%]">
        <div className="py-16 lg:py-20">
          <Retiro
            lugar={config.lugarRetiro}
            direccion={config.direccionRetiro}
            linkMapa={linkMaps(config.direccionRetiro, config.linkMapa)}
            linkWhatsApp={linkWhatsApp(config.whatsappTienda, textoConsulta())}
          />
        </div>
      </div>
    </div>
  );
}
