"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { alVolver } from "@/components/admin/al-volver";

/**
 * Trae los pedidos nuevos al volver a la pestaña o al celular. Solo para páginas sin nada que
 * escribir. Lo que se ve sigue ahí mientras tanto, también el aviso del último cambio.
 */
export function ActualizarAlVolver() {
  const router = useRouter();

  useEffect(
    () =>
      alVolver(async () => {
        // Si `refresh` no llega al servidor, Next recarga la página entera y, sin señal, la lista
        // se cambia por el error del navegador. Al despertar el celular eso es común: se prueba
        // antes con un archivo chico, y si no llega, queda lo que había.
        try {
          await fetch("/icon.png", { method: "HEAD", cache: "no-store" });
        } catch {
          return;
        }
        router.refresh();
      }),
    [router],
  );

  return null;
}
