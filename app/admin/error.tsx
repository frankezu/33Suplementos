"use client";

import { BOTON_PANEL } from "@/components/admin/clases";

/** Va acá y no en `(panel)`: así atrapa también lo que falla al leer la sesión en su layout. */
export default function ErrorPanel({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-12">
      <h1 className="font-titulo text-2xl font-bold tracking-tight">Algo falló</h1>
      <p role="alert">No pudimos cargar el panel. Probá de nuevo en unos minutos.</p>
      <button type="button" onClick={() => retry()} className={BOTON_PANEL}>
        Reintentar
      </button>
    </main>
  );
}
