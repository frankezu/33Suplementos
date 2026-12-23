import { BotonLink } from "@/components/layout/boton-link";
import { Pagina } from "@/components/layout/pagina";

export default function ProductoNoEncontrado() {
  return (
    <Pagina
      titulo={{ fuerte: "No encontramos", fino: "ese producto" }}
      bajada="Puede que ya no lo vendamos o que el link esté mal."
    >
      <BotonLink href="/productos">Ver productos</BotonLink>
    </Pagina>
  );
}
