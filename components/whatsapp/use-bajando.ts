"use client";

import { useEffect, useState } from "react";
import { seguirScroll } from "@/lib/bajando";

/** True mientras se baja por la página; false al subir o cerca de arriba. */
export function useBajando(): boolean {
  const [bajando, setBajando] = useState(false);

  useEffect(() => {
    let scroll = { bajando: false, giro: window.scrollY };
    function alMover() {
      scroll = seguirScroll(scroll, window.scrollY);
      // Con el mismo valor React no redibuja.
      setBajando(scroll.bajando);
    }
    window.addEventListener("scroll", alMover, { passive: true });
    return () => window.removeEventListener("scroll", alMover);
  }, []);

  return bajando;
}
