import type { Metadata } from "next";
import { Texto } from "@/components/ayuda/texto";
import { Pagina } from "@/components/layout/pagina";
import { TituloSeccion } from "@/components/layout/titulo-seccion";
import { BloqueConsulta } from "@/components/whatsapp/bloque-consulta";
import { bajadaProductos } from "@/lib/ayuda";
import { getCatalogo, getConfig } from "@/lib/catalogo";
import { agruparPorCategoria } from "@/lib/catalogo/categorias";
import { agruparPorProducto, conStockPrimero } from "@/lib/catalogo/productos";
import { linkGuia } from "@/lib/guia";
import { linkMaps } from "@/lib/maps";
import { linkWhatsApp, textoAyudaElegir, textoConsulta } from "@/lib/whatsapp";
import { Barra } from "./barra";
import { ListaProductos } from "./lista-productos";

export const metadata: Metadata = { title: "Productos" };
export const revalidate = 300;

export default async function PaginaProductos() {
  const [variantes, config] = await Promise.all([getCatalogo(), getConfig()]);
  const grupos = agruparPorCategoria(variantes);
  const lugar = linkMaps(config.direccionRetiro, config.linkMapa);

  return (
    <Pagina
      titulo={{ fuerte: "Todos", fino: "los suplementos" }}
      bajada={<Texto enlaces={{ lugar }}>{bajadaProductos(config)}</Texto>}
    >
      {grupos.length === 0 ? (
        <SinProductos link={linkWhatsApp(config.whatsappTienda, textoConsulta())} />
      ) : (
        <div className="flex flex-col gap-14 lg:gap-16">
          {/* En computadora las categorías ya están en el encabezado. */}
          {grupos.length > 1 && (
            <nav aria-label="Categorías" className="-mt-4 -mb-6 lg:hidden">
              <ul className="flex flex-wrap gap-2">
                {grupos.map(({ nombre, ancla }) => (
                  <li key={ancla}>
                    {/* Link común: con el de Next, a veces se perdía el #categoría. */}
                    <a
                      href={`#${ancla}`}
                      className="flex h-11 items-center rounded-lg border border-texto-suave/60 px-3 outline-none hover:border-texto-suave focus-visible:ring-3 focus-visible:ring-texto-suave"
                    >
                      {nombre}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {grupos.map(({ nombre, ancla, variantes }, i) => (
            // El margen evita que el encabezado fijo tape el título al llegar desde un link.
            <section
              key={ancla}
              id={ancla}
              className="flex scroll-mt-24 flex-col gap-5 lg:scroll-mt-32 lg:gap-6"
            >
              <TituloSeccion fuerte={nombre} link={linkGuia(ancla) ?? undefined} chico />
              <ListaProductos
                productos={conStockPrimero(agruparPorProducto(variantes))}
                primera={i === 0}
                whatsapp={config.whatsappTienda}
              />
            </section>
          ))}
          <ConsultaParaElegir link={linkWhatsApp(config.whatsappTienda, textoAyudaElegir())} />
          <Barra />
        </div>
      )}
    </Pagina>
  );
}

/** Solo si hay a quién escribirle. */
function ConsultaParaElegir({ link }: { link: string | null }) {
  if (!link) return null;
  return (
    <BloqueConsulta
      titulo="¿No sabés cuál llevar?"
      texto="Contanos qué buscás y te damos una mano."
      href={link}
    />
  );
}

function SinProductos({ link }: { link: string | null }) {
  return (
    <BloqueConsulta
      titulo="Estamos reponiendo"
      texto={link ? "Escribinos y te contamos qué hay." : "Volvé a pasar en unos días."}
      href={link}
    />
  );
}
