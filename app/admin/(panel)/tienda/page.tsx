import type { Metadata } from "next";
import {
  cerrarSesionesAdmin,
  guardarCategoriasAdmin,
  guardarDatosTienda,
} from "@/app/admin/(panel)/tienda/acciones";
import { Categorias } from "@/components/admin/categorias";
import { FormularioTienda } from "@/components/admin/formulario-tienda";
import { Sesiones } from "@/components/admin/sesiones";
import { exigirAdmin } from "@/lib/admin/sesion";
import { leerTienda, listarCategorias } from "@/lib/admin/tienda";

export const metadata: Metadata = { title: "Ajustes" };

export default async function Tienda() {
  await exigirAdmin();
  const [tienda, categorias] = await Promise.all([leerTienda(), listarCategorias()]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="font-titulo text-2xl font-bold tracking-tight">Ajustes</h1>
        <FormularioTienda tienda={tienda} guardar={guardarDatosTienda} />
      </div>
      <Categorias categorias={categorias} guardar={guardarCategoriasAdmin} />
      <Sesiones cerrar={cerrarSesionesAdmin} />
    </div>
  );
}
