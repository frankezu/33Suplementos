import { z } from "zod";

export type ConfigTienda = {
  descuentoTransferencia: number;
  alias: string;
  cvu: string;
  titular: string;
  direccionRetiro: string;
  horarioRetiro: string;
  whatsappTienda: string;
};

const filaSchema = z.object({
  descuento_transferencia: z.int().min(0).max(100),
  alias: z.string(),
  cvu: z.string(),
  titular: z.string(),
  direccion_retiro: z.string(),
  horario_retiro: z.string(),
  whatsapp_tienda: z.string(),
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
    horarioRetiro: datos?.horario_retiro ?? "",
    whatsappTienda: datos?.whatsapp_tienda ?? "",
  };
}
