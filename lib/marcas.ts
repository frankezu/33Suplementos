export type Marca = { nombre: string; logo: string; ancho: number; alto: number };

/**
 * Las marcas de la portada y de "Sobre nosotros", en el orden en que se ven. Se edita a mano: no
 * depende de los productos cargados.
 *
 * Para sumar una: el logo, para fondo claro, transparente y sin márgenes, va en public/marcas, y acá su renglón.
 * `ancho` y `alto` son lo que ocupa en la página: conviene que el archivo mida el triple.
 */
export const MARCAS: Marca[] = [
  { nombre: "ENA Sport", logo: "/marcas/ena-sport.webp", ancho: 160, alto: 64 },
  { nombre: "Star Nutrition", logo: "/marcas/star-nutrition.webp", ancho: 180, alto: 49 },
  { nombre: "Gold Nutrition", logo: "/marcas/gold-nutrition-horizontal.webp", ancho: 200, alto: 60 },
];
