import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Aviso } from "@/components/admin/aviso";
import { Wordmark } from "@/components/marca/wordmark";
import { leerAdmin, panelActivo } from "@/lib/admin/sesion";
import { Formulario } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar() {
  // Primero la sesión: leer la cookie hace que la página se arme en cada pedido y no en el build.
  if (await leerAdmin()) redirect("/admin");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <div className="flex flex-col gap-6">
        <p>
          <Wordmark className="gap-2.5" cubo="h-10" palabra="h-[1.3125rem]" />
        </p>
        <h1 className="font-titulo text-2xl font-bold tracking-tight">Entrar al panel</h1>
      </div>
      {panelActivo() ? <Formulario /> : <Aviso tipo="info">El panel todavía no está activo.</Aviso>}
    </main>
  );
}
