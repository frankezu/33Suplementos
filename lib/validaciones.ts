import { z } from "zod";
import { abreChat } from "@/lib/contacto";

/** Saca espacios, puntos, guiones, paréntesis y "+". Si queda algo que no es dígito, se rechaza. */
function soloDigitos(min: number, max: number) {
  return z
    .string()
    .transform((texto) => texto.replace(/[\s.\-()+]/g, ""))
    .pipe(z.string().regex(new RegExp(`^[0-9]{${min},${max}}$`)));
}

const itemSchema = z.object({
  id: z.int().positive(),
  cantidad: z.int().min(1).max(99),
});

export const mailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));

export const clienteSchema = z.object({
  nombre: z.string().trim().min(2).max(80),
  mail: mailSchema,
  // Primero como se escribió: el "+" dice si es de otro país.
  whatsapp: z.string().refine(abreChat).pipe(soloDigitos(8, 15)),
  dni: soloDigitos(7, 8),
});

export const checkoutSchema = z.object({
  items: z.array(itemSchema).min(1).max(30),
  /** Sin mail, vale el de la cuenta iniciada. */
  cliente: clienteSchema.partial({ mail: true }),
  /** Identifica la compra para no guardarla dos veces. Las páginas ya abiertas no lo mandan. */
  intento: z.uuid().optional(),
  /** Total que mostraba el carrito. Solo se compara con el del servidor: nunca se cobra. */
  totalVisto: z.int().optional(),
  /** Comprueba todo y no guarda nada: va antes de enviar el código. */
  soloRevisar: z.literal(true).optional(),
});

export type ItemCarrito = z.infer<typeof itemSchema>;
export type Cliente = z.infer<typeof clienteSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
