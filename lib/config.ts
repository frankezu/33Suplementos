import { z } from "zod";
import { completarNumero } from "@/lib/contacto";

export type ConfigTienda = {
  descuentoTransferencia: number;
  alias: string;
  cvu: string;
  titular: string;
  direccionRetiro: string;
  lugarRetiro: string;
  whatsappTienda: string;
  instagram: string;
  linkMapa: string;
  correoContacto: string;
};

/** La fila de `config`. El panel la lee de forma estricta. */
export const filaSchema = z.object({
  descuento_transferencia: z.int().min(0).max(100),
  alias: z.string(),
  cvu: z.string(),
  titular: z.string(),
  direccion_retiro: z.string(),
  whatsapp_tienda: z.string(),
  // Se agregaron después (0002 a 0005): si la columna todavía no existe, cuenta como vacía.
  instagram: z.string().default(""),
  link_mapa: z.string().default(""),
  lugar_retiro: z.string().default(""),
  correo_contacto: z.string().default(""),
});

/** Convierte la fila de `config`. Si falta o no es válida: textos vacíos y sin descuento. */
export function filaAConfig(fila: unknown): ConfigTienda {
  const { data: datos, error } = filaSchema.safeParse(fila);
  if (error) {
    // Solo los nombres de las columnas, no lo que tienen.
    const columnas = error.issues.map((i) => i.path.join(".")).filter(Boolean);
    console.error("[config] falta la fila o no es válida:", columnas.join(", ") || "sin fila");
  }

  return {
    descuentoTransferencia: datos?.descuento_transferencia ?? 0,
    alias: datos?.alias ?? "",
    cvu: datos?.cvu ?? "",
    titular: datos?.titular ?? "",
    direccionRetiro: datos?.direccion_retiro ?? "",
    lugarRetiro: datos?.lugar_retiro ?? "",
    whatsappTienda: completarNumero(datos?.whatsapp_tienda ?? ""),
    instagram: datos?.instagram ?? "",
    linkMapa: datos?.link_mapa ?? "",
    correoContacto: datos?.correo_contacto ?? "",
  };
}

/** Sin alias ni CVU el cliente no tiene a dónde transferir. */
export function tieneDatosDePago({ alias, cvu }: Pick<ConfigTienda, "alias" | "cvu">): boolean {
  return Boolean(alias.trim() || cvu.trim());
}
