"use client";

import { CLASES_REPISA } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";

/** Se ve si Supabase no responde y todavía no hay una versión guardada de la página. */
export default function ErrorCatalogo({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Pagina titulo={{ fuerte: "Algo falló", fino: "de nuestro lado" }}>
      <div className="flex flex-col items-start gap-7">
        <p role="alert" className="text-lg">
          No pudimos cargar el catálogo. Probá de nuevo en unos minutos.
        </p>
        <button type="button" onClick={() => retry()} className={CLASES_REPISA}>
          Reintentar
        </button>
      </div>
    </Pagina>
  );
}
