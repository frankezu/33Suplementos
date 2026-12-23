"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

type BotonCopiarProps = {
  /** Qué se copia, para lectores de pantalla: "alias", "CVU". */
  nombre: string;
  valor: string;
};

const TEXTOS = { listo: "Copiar", copiado: "Copiado", error: "Copialo a mano" };

export function BotonCopiar({ nombre, valor }: BotonCopiarProps) {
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
      className="-mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-bold text-accion-fuerte outline-none hover:text-fondo focus-visible:ring-3 focus-visible:ring-accion"
    >
      <Icono aria-hidden className="size-3.5" />
      <span aria-live="polite">{TEXTOS[estado]}</span>
      <span className="sr-only">{nombre}</span>
    </button>
  );
}
