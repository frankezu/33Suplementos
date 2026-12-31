import "server-only";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { telefonoParaEditar } from "@/lib/contacto";
import { formatearDni } from "@/lib/formato";
import { getSupabase } from "@/lib/supabase";
import { clienteSchema, type Cliente } from "@/lib/validaciones";

/**
 * Los datos de la última compra, escritos como van en el formulario. Null si nunca compró o si lo
 * guardado ya no es válido. `mail` tiene que ser el de la sesión: son datos personales.
 */
export async function leerDatosDe(mail: string): Promise<Cliente | null> {
  const { data, error } = await getSupabase()
    .from("clientes")
    .select("nombre, mail, whatsapp, dni")
    .eq("mail", mail)
    .maybeSingle();
  if (error) throw errorDeBase("leer los datos del cliente", error);
  if (!data) return null;
  const datos = {
    nombre: data.nombre,
    mail: data.mail,
    whatsapp: telefonoParaEditar(data.whatsapp),
    dni: formatearDni(data.dni),
  };
  return clienteSchema.safeParse(datos).success ? datos : null;
}
