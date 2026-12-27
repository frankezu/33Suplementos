import { CircleAlert, CircleCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** `bien`: salió. `ojo`: salió, pero hay algo para mirar. `info`: solo cuenta algo. */
export type TipoAviso = "error" | "bien" | "ojo" | "info";

const ASPECTO: Record<TipoAviso, { Icono?: LucideIcon; fondo: string; icono?: string }> = {
  error: { Icono: CircleAlert, fondo: "bg-cancelado-hondo", icono: "text-cancelado-claro" },
  bien: { Icono: CircleCheck, fondo: "bg-pagado-hondo", icono: "text-pagado" },
  ojo: { Icono: TriangleAlert, fondo: "bg-pendiente-hondo", icono: "text-pendiente" },
  info: { fondo: "border border-tarjeta bg-panel" },
};

type AvisoProps = {
  tipo?: TipoAviso;
  /** Sin texto no se ve, pero queda en la página para que el lector de pantalla anuncie el cambio. */
  children: React.ReactNode;
};

export function Aviso({ tipo = "error", children }: AvisoProps) {
  const { Icono, fondo, icono } = ASPECTO[tipo];
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={cn("flex gap-3 p-4 text-texto empty:sr-only", fondo)}
    >
      {children && (
        <>
          {Icono && <Icono aria-hidden className={cn("mt-0.5 size-5 shrink-0", icono)} />}
          <span className="min-w-0 flex-1 wrap-break-word">{children}</span>
        </>
      )}
    </p>
  );
}
