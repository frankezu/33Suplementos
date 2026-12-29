import Image from "next/image";
import type { Marca } from "@/lib/marcas";

/** Los logos de las marcas que se venden. */
export function ListaMarcas({ marcas }: { marcas: Marca[] }) {
  return (
    <ul className="flex flex-col items-start gap-7">
      {marcas.map(({ nombre, logo, ancho, alto }) => (
        <li key={nombre}>
          <Image src={logo} alt={nombre} width={ancho} height={alto} />
        </li>
      ))}
    </ul>
  );
}
