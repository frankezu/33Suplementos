"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { borrarBorrador } from "@/lib/pedidos/borrador";
import { olvidarCuenta } from "./use-cuenta";

export function CerrarSesion({ salir }: { salir: () => Promise<void> }) {
  const router = useRouter();
  const [saliendo, empezar] = useTransition();
  const [fallo, setFallo] = useState(false);

  const cerrar = () =>
    empezar(async () => {
      setFallo(false);
      try {
        await salir();
      } catch {
        // Sin conexión, la cuenta sigue abierta en este equipo: hay que decirlo.
        return empezar(() => setFallo(true));
      }
      // En un equipo compartido no queda ni el mail escrito.
      borrarBorrador();
      olvidarCuenta();
      empezar(() => router.refresh());
    });

  return (
    <div>
      <button
        type="button"
        onClick={cerrar}
        disabled={saliendo}
        className="group flex min-h-11 items-center gap-2 rounded-sm text-accion-fuerte outline-offset-2 outline-current focus-visible:outline-2 disabled:opacity-60"
      >
        <LogOut aria-hidden className="size-4.5" />
        <span className="underline underline-offset-4 group-hover:decoration-2">
          {saliendo ? "Cerrando sesión…" : "Cerrar sesión"}
        </span>
      </button>
      <p role="alert" className="text-sm text-aviso empty:hidden">
        {fallo && "No pudimos cerrar la sesión. Probá de nuevo."}
      </p>
    </div>
  );
}
