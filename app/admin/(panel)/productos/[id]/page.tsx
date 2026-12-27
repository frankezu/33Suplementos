import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  guardarProductoAdmin,
  subirFotoProducto,
} from "@/app/admin/(panel)/productos/acciones";
import { FormularioProducto } from "@/components/admin/formulario-producto";
import { Espera } from "@/components/admin/ir";
import { FOCO } from "@/components/layout/foco";
import { leerNumero } from "@/lib/admin/estados";
import { leerProducto, opcionesDelFormulario } from "@/lib/admin/productos";
import { exigirAdmin } from "@/lib/admin/sesion";
import { nombreConSubmarca } from "@/lib/catalogo/productos";

type Props = { params: Promise<{ id: string }> };

/** El título de la pestaña y la página piden lo mismo: se lee una sola vez. */
const leer = cache(async (texto: string) => {
  const id = leerNumero(texto);
  return id ? leerProducto(id) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await exigirAdmin();
  const producto = await leer((await params).id);
  return { title: producto ? nombreConSubmarca(producto) : "Editar producto" };
}

export default async function EditarProducto({ params }: Props) {
  await exigirAdmin();
  const producto = await leer((await params).id);
  if (!producto) notFound();
  const opciones = await opcionesDelFormulario();

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/admin/productos"
        className={`flex h-11 items-center self-start text-texto-suave hover:text-texto ${FOCO}`}
      >
        ← Productos
        <Espera />
      </Link>
      <h1 className="font-titulo text-2xl font-bold tracking-tight wrap-break-word">
        {nombreConSubmarca(producto)}
      </h1>
      <FormularioProducto
        key={producto.id}
        producto={producto}
        {...opciones}
        guardar={guardarProductoAdmin}
        subir={subirFotoProducto}
      />
    </div>
  );
}
