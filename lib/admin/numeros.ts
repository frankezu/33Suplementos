// Sin `server-only`: el navegador lee y escribe los números igual que el servidor.
import { formatearPesos } from "@/lib/formato";

export const MAXIMO_STOCK = 9999;

// Sin separadores, o con puntos cada tres cifras.
const ENTERO = /^(\d+|[1-9]\d{0,2}(\.\d{3})+)$/;
// Hasta dos decimales: "1.000" es mil, no uno.
const DECIMAL = /^\d+([.,]\d{1,2})?$/;

/** "45000", "45.000" o "$ 45.000" → 45000. Con decimales o cualquier duda, null. */
export function leerPesos(texto: string): number | null {
  const limpio = texto.trim().replace(/^\$\s*/, "");
  return ENTERO.test(limpio) ? Number(limpio.replaceAll(".", "")) : null;
}

/** "32,5" o "32.5" → 32.5. */
export function leerDecimal(texto: string): number | null {
  const limpio = texto.trim();
  return DECIMAL.test(limpio) ? Number(limpio.replace(",", ".")) : null;
}

/** 45000 → "45.000", como lo escribiría una persona. */
export function escribirNumero(numero: number): string {
  return formatearPesos(numero).slice(1);
}

/** Menos de la mitad o más del doble: puede faltar o sobrar un cero. */
export function cambioRaro(antes: number, despues: number): boolean {
  return despues < antes / 2 || despues > antes * 2;
}

/** El dígito de control de un bloque de CBU o CVU, con un peso por número. */
function control(numeros: string, pesos: string): number {
  const suma = [...numeros].reduce((total, n, i) => total + Number(n) * Number(pesos[i]), 0);
  return (10 - (suma % 10)) % 10;
}

/** 22 números: dos bloques, cada uno termina en su dígito de control. */
export function cvuValido(cvu: string): boolean {
  return (
    /^\d{22}$/.test(cvu) &&
    control(cvu.slice(0, 7), "7139713") === Number(cvu[7]) &&
    control(cvu.slice(8, 21), "3971397139713") === Number(cvu[21])
  );
}
