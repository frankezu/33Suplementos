import Link from "next/link";
import { ANCHO_TEXTO, BOTON_SECUNDARIO } from "@/components/admin/clases";
import { Espera } from "@/components/admin/ir";
import { cn } from "@/lib/utils";

/** Un pedido o un producto que no existe. Va acá para verse adentro del marco del panel. */
export default function PaginaNoEncontrada() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-titulo text-2xl font-bold tracking-tight text-balance">No encontramos esa página</h1>
      <Link href="/admin" className={cn(BOTON_SECUNDARIO, ANCHO_TEXTO)}>
        Volver a los pedidos
        <Espera />
      </Link>
    </div>
  );
}
