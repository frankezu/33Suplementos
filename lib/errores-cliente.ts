import type { Cliente } from "@/lib/validaciones";

export type ErroresCliente = Partial<Record<keyof Cliente, string>>;

/** Los límites tienen que coincidir con los de `lib/validaciones.ts`. */
const MENSAJES: Record<keyof Cliente, string> = {
  nombre: "Escribí tu nombre y apellido (entre 2 y 80 letras).",
  mail: "Escribí un mail válido. Ejemplo: nombre@ejemplo.com",
  whatsapp:
    "Escribí el número con código de área, sin 0 ni 15. Ejemplo: 11 1234-5678. Si es de otro país, empezá con +.",
  dni: "El DNI tiene que tener 7 u 8 números. Ejemplo: 12.345.678",
};

/** Pasa los campos del error 400 (`cliente.mail`) a un mensaje por cada campo del formulario. */
export function erroresCliente(campos: string[]): ErroresCliente {
  const claves = Object.keys(MENSAJES) as (keyof Cliente)[];
  return Object.fromEntries(
    claves.filter((c) => campos.includes(`cliente.${c}`)).map((c) => [c, MENSAJES[c]]),
  );
}
