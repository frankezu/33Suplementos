import Link from "next/link";

export default function ProductoNoEncontrado() {
  return (
    <div className="flex flex-col items-start gap-6 py-10">
      <h1 className="font-titulo text-3xl font-bold tracking-tight">No encontramos ese producto</h1>
      <p className="text-lg">Puede que ya no lo vendamos o que el link esté mal.</p>
      <Link
        href="/productos"
        className="flex h-14 w-full items-center justify-center rounded-lg bg-texto px-10 text-lg font-bold text-fondo outline-none hover:bg-nicho focus-visible:ring-3 focus-visible:ring-texto-suave sm:w-fit"
      >
        Ver productos
      </Link>
    </div>
  );
}
