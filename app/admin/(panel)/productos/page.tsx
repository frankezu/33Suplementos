import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { cambiarStockOpcion } from "@/app/admin/(panel)/productos/acciones";
import {
  ANCHO_TEXTO,
  BOTON_LIVIANO,
  BOTON_PANEL,
  TARJETA,
  TITULO_BLOQUE,
} from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import { Oculto } from "@/components/admin/oculto";
import { Stock } from "@/components/admin/stock";
import { FOCO } from "@/components/layout/foco";
import { Miniatura } from "@/components/producto/miniatura";
import {
  fotoDeProducto,
  listarProductos,
  precioActual,
  type OpcionAdmin,
  type ProductoAdmin,
} from "@/lib/admin/productos";
import { exigirAdmin } from "@/lib/admin/sesion";
import { nombreConSubmarca } from "@/lib/catalogo/productos";
import { formatearPesos } from "@/lib/formato";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Productos" };

/** La lista ya viene ordenada: cada categoría es un tramo seguido. */
function porCategoria(productos: ProductoAdmin[]) {
  const grupos = new Map<number, ProductoAdmin[]>();
  for (const producto of productos) {
    const grupo = grupos.get(producto.categoriaId);
    if (grupo) grupo.push(producto);
    else grupos.set(producto.categoriaId, [producto]);
  }
  return [...grupos];
}

function Opcion({ producto, opcion }: { producto: string; opcion: OpcionAdmin }) {
  const nombre = [opcion.sabor, opcion.tamano].filter(Boolean).join(" ") || "Única opción";
  const precio = precioActual(opcion);
  return (
    <Stock
      id={opcion.id}
      nombre={`${producto}, ${nombre}`}
      precio={formatearPesos(precio)}
      antes={precio < opcion.precio ? formatearPesos(opcion.precio) : undefined}
      stock={opcion.stock}
      cambiar={cambiarStockOpcion}
    >
      <p className="flex flex-wrap items-center gap-x-2">
        <span className="min-w-0 text-balance wrap-break-word">{nombre}</span>
        {!opcion.activo && <Oculto texto="Oculta" />}
      </p>
    </Stock>
  );
}

function Producto({ producto }: { producto: ProductoAdmin }) {
  const nombre = nombreConSubmarca(producto);
  return (
    <article className={cn(TARJETA, "gap-2 py-3")}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_1fr] gap-x-3">
        <Miniatura
          foto={fotoDeProducto(producto)}
          nombre={producto.nombre}
          marca={producto.marca}
          sizes="64px"
          // El fondo claro de las fotos, como en la tienda: la foto se mezcla con él.
          className="row-span-2 w-16 self-start bg-nicho"
        />
        <div className="row-span-2">
          <p className="text-sm text-texto-suave">{producto.marca}</p>
          <h3 className="flex flex-wrap items-center gap-x-2 leading-5.5 font-bold">
            <span className="min-w-0 wrap-break-word">{nombre}</span>
            {!producto.activo && <Oculto texto="Oculto" />}
          </h3>
        </div>
        <Link
          href={`/admin/productos/${producto.id}`}
          className={cn(BOTON_LIVIANO, "-mr-2 gap-1.5 justify-self-end [&_svg]:size-4")}
        >
          <Pencil aria-hidden className="text-texto-suave max-[359px]:hidden" />
          <span>
            Editar<span className="sr-only"> {`${producto.marca} ${nombre}`}</span>
          </span>
          <Espera />
        </Link>
        {/* Una vez por producto, centrado sobre los números: lo que mide un botón a la derecha. En un
            teléfono angosto va en su renglón, para dejarle lugar al nombre. */}
        <p
          aria-hidden
          className="mr-12 w-14 self-end justify-self-end text-center text-sm text-texto-suave max-[380px]:col-span-3"
        >
          Stock
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {producto.opciones.map((opcion) => (
          <li key={opcion.id}>
            {/* Con la marca: varias pueden tener un producto que se llama igual. */}
            <Opcion producto={`${producto.marca} ${nombre}`} opcion={opcion} />
          </li>
        ))}
      </ul>
    </article>
  );
}

export default async function Productos() {
  await exigirAdmin();
  const productos = await listarProductos();
  const categorias = porCategoria(productos);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-titulo text-2xl font-bold tracking-tight">Productos</h1>
          <Link href="/admin/productos/nuevo" className={cn(BOTON_PANEL, ANCHO_TEXTO)}>
            <Plus aria-hidden />
            <span>
              Agregar<span className="sr-only"> producto</span>
            </span>
            <Espera />
          </Link>
        </div>
        {categorias.length > 1 && (
          <nav aria-label="Categorías">
            <ul className="flex flex-wrap gap-x-5">
              {categorias.map(([categoriaId, lista]) => (
                <li key={categoriaId}>
                  <a
                    href={`#categoria-${categoriaId}`}
                    className={`flex h-11 items-center text-sm font-medium underline underline-offset-4 ${FOCO}`}
                  >
                    {lista[0].categoria}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      {productos.length === 0 && <p className="text-texto-suave">Todavía no hay productos.</p>}
      {categorias.map(([categoriaId, lista]) => (
        <section
          key={categoriaId}
          id={`categoria-${categoriaId}`}
          aria-labelledby={`titulo-categoria-${categoriaId}`}
          // El margen deja libre el encabezado del panel, que mide 100 px.
          className="flex scroll-mt-28 flex-col gap-2"
        >
          <h2 id={`titulo-categoria-${categoriaId}`} className={TITULO_BLOQUE}>
            {lista[0].categoria}
          </h2>
          {lista.map((producto) => (
            <Producto key={producto.id} producto={producto} />
          ))}
        </section>
      ))}
    </div>
  );
}
