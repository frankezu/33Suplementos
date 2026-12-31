import type { Marca } from "@/lib/marcas";

/** En la portada van más chicos que en "Sobre nosotros": acompañan al título. */
const ESCALA = 0.72;

/**
 * Los logos en una fila, de un solo color, para que no compitan con el cubo: del archivo se usa solo
 * la forma. Si no entran, se achican todos por igual. Van apoyados en la misma línea de abajo.
 */
export function LogosPortada({ marcas }: { marcas: Marca[] }) {
  return (
    <ul aria-label="Marcas que vendemos" className="flex items-end gap-6 pt-2 pb-1.5 sm:gap-8 lg:pb-2">
      {marcas.map(({ nombre, logo, ancho, alto }) => (
        // Crece según su ancho: así todos mantienen la proporción entre sí.
        <li
          key={nombre}
          style={{ flex: `${ancho} 1 0`, maxWidth: ancho * ESCALA }}
          className="min-w-0"
        >
          <span
            role="img"
            aria-label={nombre}
            style={{ aspectRatio: `${ancho} / ${alto}`, maskImage: `url("${logo}")` }}
            className="block bg-texto mask-contain mask-bottom mask-no-repeat"
          />
        </li>
      ))}
    </ul>
  );
}
