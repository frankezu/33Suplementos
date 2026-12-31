"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { camposConError, registrarError, type Resultado } from "@/lib/admin/accion";
import { avisarATodos } from "@/lib/admin/avisar";
import { conTope } from "@/lib/admin/con-tope";
import { dispositivo } from "@/lib/admin/dispositivo";
import { MAIL_INVALIDO } from "@/lib/admin/ingreso";
import { mailIngreso } from "@/lib/admin/mail";
import { entrar, pedirCodigo, salir } from "@/lib/admin/sesion";
import { formatearFecha } from "@/lib/formato";
import { conexion, permitir } from "@/lib/limites";

// Las únicas acciones del panel que no pasan por `conAdmin`: todavía no hay sesión.

const mailSchema = z.string().trim().toLowerCase().pipe(z.email(MAIL_INVALIDO).max(254));
const ingresoSchema = z.object({ mail: mailSchema, codigo: z.string().max(20) });

/**
 * Responde lo mismo, y antes de buscar el mail: ni la respuesta ni la demora dicen si está
 * autorizado. Si el código no se pudo enviar, queda solo en el registro; con tope, porque si no
 * contesta nadie, Netlify corta antes de anotarlo.
 */
export async function pedirCodigoAdmin(mail: unknown): Promise<Resultado> {
  const validado = z.object({ mail: mailSchema }).safeParse({ mail });
  if (!validado.success) {
    const campos = camposConError(validado.error);
    return { ok: false, error: campos.mail, campos };
  }
  const { mail: para } = validado.data;
  const red = await conexion();
  const enviar = async () => {
    // Resend es el mismo para toda la tienda: nadie puede gastar sus envíos pidiendo códigos del panel.
    if (await permitir("codigo-panel", red, 10, 1440)) await pedirCodigo(para);
    else registrarError({ code: "tope de códigos por conexión" });
  };
  after(() =>
    conTope(enviar(), { ms: 8000, codigo: "código sin respuesta" }).catch(registrarError),
  );
  return { ok: true, datos: null };
}

export async function entrarAdmin(mail: unknown, codigo: unknown): Promise<Resultado> {
  const incorrecto = { ok: false, error: "El código no es correcto o ya venció." } as const;
  const validado = ingresoSchema.safeParse({ mail, codigo });
  if (!validado.success) return incorrecto;
  try {
    if (!(await entrar(validado.data.mail, validado.data.codigo))) return incorrecto;
  } catch (error) {
    registrarError(error);
    return { ok: false, error: "No pudimos comprobar el código. Probá en unos minutos." };
  }
  const aviso = mailIngreso({
    quien: validado.data.mail,
    cuando: formatearFecha(new Date().toISOString()),
    dispositivo: dispositivo((await headers()).get("user-agent")),
  });
  // Antes de `redirect`, que corta la acción. Si el mail tarda o falla, igual se entra.
  after(() => avisarATodos(aviso));
  redirect("/admin");
}

export async function salirAdmin(): Promise<void> {
  try {
    await salir();
  } catch (error) {
    registrarError(error);
  }
  redirect("/admin/entrar");
}
