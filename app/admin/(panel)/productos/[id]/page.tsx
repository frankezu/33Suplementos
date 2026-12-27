import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Editar producto" };

export default async function EditarProducto({ params }: Props) {
  await exigirAdmin();
  const id = leerNumero((await params).id);
  const producto = id ? await leerProducto(id) : null;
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
      <h1 className="font-titulo text-3xl font-bold tracking-tight">Editar producto</h1>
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
