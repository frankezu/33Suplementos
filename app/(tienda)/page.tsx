import { Pasos } from "@/components/ayuda/pasos";
import { Estantes } from "@/components/inicio/estantes";
import { Portada } from "@/components/inicio/portada";
import { Retiro } from "@/components/inicio/retiro";
import { TituloSeccion } from "@/components/layout/titulo-seccion";
import { PASOS } from "@/lib/ayuda";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { imagenEnvase, tipoEnvase } from "@/lib/catalogo/envase";
import { ofertas } from "@/lib/catalogo/ofertas";
import { destacados } from "@/lib/catalogo/productos";
import { linkMaps } from "@/lib/maps";
import { linkWhatsApp, textoConsulta } from "@/lib/whatsapp";
import { ListaOfertas } from "./lista-ofertas";

export const revalidate = 300;

/** Con más, los envases quedan demasiado finitos. */
const MAXIMO_POR_ESTANTE = 9;

export default async function Inicio() {
  const [variantes, config] = await Promise.all([getCatalogo(), getConfig()]);
  const { descuentoTransferencia } = config;
  const enOferta = ofertas(variantes, 4);
  // El primero se ve más grande: mejor un frasco que un doypack.
  const enPortada = destacados(variantes, 2).sort(
    (a, b) => Number(tipoEnvase(b.tamano) === "frasco") - Number(tipoEnvase(a.tamano) === "frasco"),
  );

  return (
    <div className="-mb-12">
      <Portada
        titulo={{ fuerte: "Las mejores marcas", fino: "del país, en Allen" }}
        texto="Comprá hoy y retirá mañana mismo, así de sencillo."
        beneficio={
          descuentoTransferencia > 0
            ? `${descuentoTransferencia} % de descuento por transferencia`
            : null
        }
        boton={{ texto: "Ver productos", href: "/productos" }}
        productos={enPortada.map((v) => ({
          id: v.id,
          nombre: `${v.marca} ${v.nombre}`,
          foto: v.imagen!,
          precio: v.precio,
          precioOferta: v.precioOferta,
          href: `/productos/${v.productoId}`,
        }))}
      />
      <section className="flex flex-col gap-7 py-14 lg:py-20">
        <TituloSeccion
          fuerte="Cómo"
          fino="comprar"
          link={{ texto: "Preguntas frecuentes", href: "/preguntas-frecuentes" }}
        />
        <Pasos momentos={PASOS} />
      </section>
      {enOferta.length > 0 && (
        <section className="franja overflow-x-clip bg-estante">
          <div className="flex flex-col gap-8 pt-16 lg:pt-20">
            <TituloSeccion fuerte="Ofertas" link={{ texto: "Ver todo", href: "/productos" }} />
            <ListaOfertas variantes={enOferta} />
          </div>
        </section>
      )}
      {variantes.length > 0 && (
        <section className="franja bg-estante-hondo">
          <div className="flex flex-col gap-10 pt-16 pb-20 lg:pt-20">
            <TituloSeccion fuerte="Toda" fino="la góndola" />
            <Estantes
              estantes={agruparPorCategoria(variantes).map((c) => ({
                nombre: c.nombre,
                href: `/productos#${c.ancla}`,
                envases: c.variantes
                  .slice(0, MAXIMO_POR_ESTANTE)
                  .map((v, i) => imagenEnvase(v.tamano, i)),
              }))}
            />
          </div>
        </section>
      )}
      <div className="franja bg-panel">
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
