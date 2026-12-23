import { cn } from "@/lib/utils";

type RepisaProps = {
  className?: string;
  children: React.ReactNode;
};

/** El frente de la góndola: canto claro arriba, a todo el ancho, y sombra hacia abajo. */
export function Repisa({ className, children }: RepisaProps) {
  return (
    <div
      className={cn(
        "franja relative z-10 border-t-[7px] border-repisa-canto bg-repisa shadow-repisa",
        className,
      )}
    >
      {children}
    </div>
  );
}
