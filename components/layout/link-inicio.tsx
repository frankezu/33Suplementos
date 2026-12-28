"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type LinkInicioProps = {
  className?: string;
  /** El `Wordmark`, con la medida de cada lugar. */
  children: React.ReactNode;
  onClick?: () => void;
};

/** El nombre de la tienda: lleva al inicio y, si ya estás ahí, sube al principio. */
export function LinkInicio({ className, children, onClick }: LinkInicioProps) {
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
      {children}
    </Link>
  );
}
