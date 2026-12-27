type AvisoProps = {
  tipo?: "error" | "info";
  /** Sin texto no se ve, pero queda en la página para que el lector de pantalla anuncie el cambio. */
  children: React.ReactNode;
};

export function Aviso({ tipo = "error", children }: AvisoProps) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={`bg-panel p-4 empty:sr-only ${tipo === "error" ? "text-destructive" : "text-texto"}`}
    >
      {children}
    </p>
  );
}
