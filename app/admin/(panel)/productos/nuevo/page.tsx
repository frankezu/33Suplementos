import type { Metadata } from "next";
import Link from "next/link";
import {
  guardarProductoAdmin,
  subirFotoProducto,
} from "@/app/admin/(panel)/productos/acciones";
import { FormularioProducto } from "@/components/admin/formulario-producto";
import { FOCO } from "@/components/layout/foco";
import { opcionesDelFormulario } from "@/lib/admin/productos";
import { exigirAdmin } from "@/lib/admin/sesion";

export const metadata: Metadata = { title: "Agregar producto" };

export default async function ProductoNuevo() {
  await exigirAdmin();
  const opciones = await opcionesDelFormulario();

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/admin/productos"
        className={`flex h-11 items-center self-start text-texto-suave hover:text-texto ${FOCO}`}
      >
        ← Productos
      </Link>
      <h1 className="font-titulo text-2xl font-bold tracking-tight">Agregar producto</h1>
      <FormularioProducto
        producto={null}
        {...opciones}
        guardar={guardarProductoAdmin}
        subir={subirFotoProducto}
      />
    </div>
  );
}
