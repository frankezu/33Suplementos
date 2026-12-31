import { leerDatosDe } from "@/lib/cuenta/datos";
import { registrarError } from "@/lib/cuenta/registrar";
import { leerCliente, renovarCliente } from "@/lib/cuenta/sesion";
import type { Cliente } from "@/lib/validaciones";

/** `datos`: los de la última compra. Null si entró pero nunca compró. */
export type Cuenta = { mail: string; datos: Omit<Cliente, "mail"> | null };

/**
 * La cuenta iniciada en este equipo, para el carrito, que va en caché y no puede leer la cookie. Lleva
 * datos personales: solo los del mail de la sesión, y nunca se guarda. Si falla, se compra con código.
 */
export async function GET(): Promise<Response> {
  let cuenta: Cuenta | null = null;
  try {
    const mail = await leerCliente();
    // También borra la marca del ícono si la sesión ya no sirve.
    await renovarCliente();
    if (mail) {
      const guardados = await leerDatosDe(mail);
      const datos = guardados && {
        nombre: guardados.nombre,
        whatsapp: guardados.whatsapp,
        dni: guardados.dni,
      };
      cuenta = { mail, datos };
    }
  } catch (error) {
    registrarError(error);
  }
  return Response.json({ cuenta }, { headers: { "Cache-Control": "no-store" } });
}
