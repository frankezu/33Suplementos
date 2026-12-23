import Image from "next/image";
import Link from "next/link";
import { Repisa } from "@/components/layout/repisa";
import { Sigla } from "@/components/marca/sigla";
import { EtiquetaPrecio } from "@/components/producto/etiqueta-precio";

type ProductoPortada = {
  id: number;
  nombre: string;
  /** Con el fondo quitado: va directo sobre el azul. */
  foto: string;
  precio: number;
  precioOferta: number | null;
  href: string;
};

type PortadaProps = {
  titulo: { fuerte: string; fino: string };
  texto: string;
  /** Mensaje aparte, más destacado. Null si no hay. */
  beneficio: string | null;
  boton: { texto: string; href: string };
  /** Hasta dos. Sin ninguno, el mensaje ocupa toda la portada. */
  productos: ProductoPortada[];
};

/** Bloque principal del inicio: el mensaje, un botón y los productos parados en la repisa. */
export function Portada({ titulo, texto, beneficio, boton, productos }: PortadaProps) {
  const conProductos = productos.length > 0;
  return (
    <div className="-mt-6">
      <section className="franja overflow-clip bg-panel">
        <div className={`relative isolate ${conProductos ? "grid lg:grid-cols-[1.08fr_1fr]" : ""}`}>
          <div className="flex flex-col justify-center gap-6 py-10 lg:min-h-[38rem] lg:py-16 lg:pr-10">
            <h1 className="font-titulo text-[clamp(2.6rem,6.6vw,5.4rem)] leading-[0.94] font-bold tracking-tighter text-balance">
              {titulo.fuerte}{" "}
              <span className="block font-light text-texto-suave">{titulo.fino}</span>
            </h1>
            <p className="text-lg text-balance sm:text-xl">{texto}</p>
            <Link
              href={boton.href}
              className="flex h-14 w-full items-center justify-center rounded-lg bg-texto px-10 text-lg font-bold text-fondo outline-none hover:bg-nicho focus-visible:ring-3 focus-visible:ring-texto-suave sm:w-fit"
            >
              {boton.texto}
            </Link>
          </div>
          {conProductos && (
            <div className="relative isolate flex h-96 items-end justify-center gap-6 sm:h-[30rem] lg:h-auto lg:gap-10">
              {/* El cartel de la góndola, arriba de los productos. */}
              <Sigla
                className="absolute inset-x-0 top-6 -z-10 text-center text-[clamp(10rem,54vw,17rem)] text-texto/20 lg:top-10 lg:text-[clamp(17rem,27vw,23rem)]"
                classNameS="text-texto-suave/60"
              />
              {productos.map((p, i) => (
                <div
                  key={p.id}
                  className={`relative ${i === 0 ? "h-[66%] w-[42%] lg:h-[67%] lg:w-60" : "h-[49%] w-[38%] lg:h-[50%] lg:w-56"}`}
                >
                  <Image
                    src={p.foto}
                    alt={p.nombre}
                    fill
                    sizes="(min-width: 1024px) 320px, 45vw"
                    preload
                    className="object-contain object-bottom drop-shadow-lg"
                  />
                </div>
              ))}
            </div>
          )}
          {!conProductos && (
            <Sigla
              className="block pb-10 text-center text-[clamp(10rem,54vw,17rem)] text-adorno lg:absolute lg:right-0 lg:bottom-4 lg:-z-10 lg:pb-0 lg:text-[clamp(17rem,34vw,30rem)]"
              classNameS="text-texto-suave/30"
            />
          )}
        </div>
      </section>

      {(beneficio || conProductos) && (
        <Repisa>
          <div className="grid items-center gap-x-8 gap-y-3 py-3 lg:min-h-24 lg:grid-cols-[1.08fr_1fr]">
            {beneficio && (
              <p className="font-titulo text-xl leading-tight font-bold sm:text-2xl">{beneficio}</p>
            )}
            {conProductos && (
              <ul className="grid grid-cols-2 gap-3 lg:col-start-2 lg:gap-5">
                {productos.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={p.href}
                      className="block h-full outline-none focus-visible:ring-3 focus-visible:ring-texto-suave"
                    >
                      <EtiquetaPrecio
                        texto={p.nombre}
                        precio={p.precio}
                        precioOferta={p.precioOferta}
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Repisa>
      )}
    </div>
  );
}
