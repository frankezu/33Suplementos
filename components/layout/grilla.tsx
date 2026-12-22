type GrillaProps = {
  children: React.ReactNode;
};

export function Grilla({ children }: GrillaProps) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{children}</div>;
}
