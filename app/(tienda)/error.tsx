"use client";

import { Button } from "@/components/ui/button";

/** Se ve si Supabase no responde y todavía no hay una versión guardada de la página. */
export default function ErrorCatalogo({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p role="alert">No pudimos cargar el catálogo. Probá de nuevo en unos minutos.</p>
      <Button onClick={() => retry()} className="h-11 bg-accion px-6 text-texto">
        Reintentar
      </Button>
    </div>
  );
}
