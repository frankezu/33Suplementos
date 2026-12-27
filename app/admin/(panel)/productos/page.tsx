import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { cambiarStockOpcion } from "@/app/admin/(panel)/productos/acciones";
import { BOTON_PANEL, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import { Oculto } from "@/components/admin/oculto";
import { Stock } from "@/components/admin/stock";
import { Miniatura } from "@/components/producto/miniatura";
import {
  fotoDeProducto,
  listarProductos,
  precioActual,
  type OpcionAdmin,
  type ProductoAdmin,
} from "@/lib/admin/productos";
import { exigirAdmin } from "@/lib/admin/sesion";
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
    <>
      <div className="flex items-baseline justify-between gap-3">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2">
          <span className="min-w-0 wrap-break-word">{nombre}</span>
          {!opcion.activo && <Oculto texto="Oculta" />}
        </p>
        <p className="shrink-0 text-right">
          {precio < opcion.precio && (
            <s className="mr-2 text-sm text-texto-suave">
              <span className="sr-only">Antes </span>
              {formatearPesos(opcion.precio)}
            </s>
          )}
          <span className="font-bold">{formatearPesos(precio)}</span>
        </p>
      </div>
      <Stock
        id={opcion.id}
        nombre={`${producto}, ${nombre}`}
        stock={opcion.stock}
        cambiar={cambiarStockOpcion}
      />
    </>
  );
}

function Producto({ producto }: { producto: ProductoAdmin }) {
  const nombre = [producto.submarca, producto.nombre].filter(Boolean).join(" ");
  return (
    <article className="flex flex-col gap-5 bg-estante p-4 shadow-panel">
      <div className="flex items-start gap-3">
        <Miniatura
          foto={fotoDeProducto(producto)}
          nombre={producto.nombre}
          marca={producto.marca}
          sizes="80px"
          // Claro, como en la tienda: la foto se mezcla con el fondo y sobre azul sale negra.
          className="w-20 shrink-0 bg-nicho"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm text-texto-suave">{producto.marca}</p>
          <h3 className="flex flex-wrap items-center gap-x-2 leading-snug font-bold sm:text-lg">
            <span className="min-w-0 wrap-break-word">{nombre}</span>
            {!producto.activo && <Oculto texto="Oculto" />}
          </h3>
        </div>
        <Link
          href={`/admin/productos/${producto.id}`}
          className={cn(BOTON_SECUNDARIO, "w-auto shrink-0 gap-1.5 px-3 [&_svg]:size-4")}
        >
          <Pencil aria-hidden className="text-texto-suave max-[359px]:hidden" />
          <span>
            Editar<span className="sr-only"> {`${producto.marca} ${nombre}`}</span>
          </span>
          <Espera />
        </Link>
      </div>
      <ul className="flex flex-col gap-6">
        {producto.opciones.map((opcion) => (
          <li key={opcion.id} className="flex flex-col gap-2">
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

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-titulo text-3xl font-bold tracking-tight">Productos</h1>
      <Link href="/admin/productos/nuevo" className={BOTON_PANEL}>
        <Plus aria-hidden />
        Agregar producto
        <Espera />
      </Link>
      {productos.length === 0 && <p className="text-texto-suave">Todavía no hay productos.</p>}
      {porCategoria(productos).map(([categoriaId, lista]) => (
        <section key={categoriaId} className="flex flex-col gap-4">
          <h2 className="font-titulo text-xl font-bold">{lista[0].categoria}</h2>
          {lista.map((producto) => (
            <Producto key={producto.id} producto={producto} />
          ))}
        </section>
      ))}
    </div>
  );
}
