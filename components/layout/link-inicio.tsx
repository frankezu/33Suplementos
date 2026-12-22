"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/marca/wordmark";

type LinkInicioProps = {
  className?: string;
  classNameNombre?: string;
  onClick?: () => void;
};

/** El nombre de la tienda: lleva al inicio y, si ya estás ahí, sube al principio. */
export function LinkInicio({ className, classNameNombre, onClick }: LinkInicioProps) {
  const enInicio = usePathname() === "/";
  return (
    <Link
      href="/"
      onClick={() => {
        onClick?.();
        if (enInicio) window.scrollTo(0, 0);
      }}
      className={className}
    >
      <Wordmark className={classNameNombre} />
    </Link>
  );
}
