import { z } from "zod";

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

const filaSchema = z.object({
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
  const datos = filaSchema.safeParse(fila).data;

  return {
    descuentoTransferencia: datos?.descuento_transferencia ?? 0,
    alias: datos?.alias ?? "",
    cvu: datos?.cvu ?? "",
    titular: datos?.titular ?? "",
    direccionRetiro: datos?.direccion_retiro ?? "",
    lugarRetiro: datos?.lugar_retiro ?? "",
    whatsappTienda: datos?.whatsapp_tienda ?? "",
    instagram: datos?.instagram ?? "",
    linkMapa: datos?.link_mapa ?? "",
    correoContacto: datos?.correo_contacto ?? "",
  };
}
