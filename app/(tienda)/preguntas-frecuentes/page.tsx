import type { Metadata } from "next";
import { Preguntas } from "@/components/ayuda/preguntas";
import { preguntasFrecuentes } from "@/lib/ayuda";
import { getConfig } from "@/lib/catalogo";

export const metadata: Metadata = { title: "Preguntas frecuentes" };
export const revalidate = 300;

export default async function PreguntasFrecuentes() {
  const config = await getConfig();
  return (
    <>
      <h1 className="mb-6 font-titulo text-3xl font-bold">Preguntas frecuentes</h1>
      <Preguntas preguntas={preguntasFrecuentes(config)} />
    </>
  );
}
