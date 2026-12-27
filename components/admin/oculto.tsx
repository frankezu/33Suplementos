import { EyeOff } from "lucide-react";

/** En ámbar: está cargado, pero el cliente no lo ve. */
export function Oculto({ texto }: { texto: "Oculto" | "Oculta" }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-bold text-pendiente">
      <EyeOff aria-hidden className="size-4 shrink-0" />
      {texto}
    </span>
  );
}
