"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type BotonCopiarProps = {
  /** Qué se copia, para lectores de pantalla: "alias", "CVU". */
  nombre: string;
  valor: string;
  /** Subrayado y sin contorno, donde ya hay botones más importantes. */
  comoLink?: boolean;
};

const CLASES_LINK =
  "group flex min-h-11 shrink-0 items-center gap-2 rounded-sm text-accion-fuerte outline-offset-2 outline-current focus-visible:outline-2";
const CLASES_BOTON =
  "contorno-boton letra-boton flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs text-accion-fuerte outline-none hover:bg-nicho focus-visible:ring-3 focus-visible:ring-accion sm:px-3";

const TEXTOS = { listo: "Copiar", copiado: "Copiado", error: "Copialo a mano" };

export function BotonCopiar({ nombre, valor, comoLink = false }: BotonCopiarProps) {
  const [estado, setEstado] = useState<keyof typeof TEXTOS>("listo");

  useEffect(() => {
    if (estado === "listo") return;
    const espera = setTimeout(() => setEstado("listo"), 2500);
    return () => clearTimeout(espera);
  }, [estado]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
      setEstado("copiado");
    } catch {
      // El navegador puede no dar permiso: el dato queda a la vista para seleccionarlo.
      setEstado("error");
    }
  }

  const Icono = estado === "copiado" ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copiar}
      className={comoLink ? CLASES_LINK : CLASES_BOTON}
    >
      <Icono aria-hidden className={comoLink ? "size-4.5" : "size-3.5 max-sm:hidden"} />
      <span
        aria-live="polite"
        className={cn(comoLink && "underline underline-offset-4 group-hover:decoration-2")}
      >
        {TEXTOS[estado]}
      </span>
      <span className="sr-only">{nombre}</span>
    </button>
  );
}
