"use client";

import { useEffect, useState } from "react";
import { seguirScroll } from "@/lib/bajando";

/** True hasta que se sube, y otra vez mientras se baja. */
export function useBajando(): boolean {
  const [bajando, setBajando] = useState(true);

  useEffect(() => {
    let scroll = { bajando: true, giro: Math.max(0, window.scrollY) };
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
