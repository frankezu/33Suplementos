"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { camposConError, registrarError, type Resultado } from "@/lib/admin/accion";
import { MAIL_INVALIDO } from "@/lib/admin/ingreso";
import { entrar, pedirCodigo, salir } from "@/lib/admin/sesion";

// Las únicas acciones del panel que no pasan por `conAdmin`: todavía no hay sesión.

const mailSchema = z.string().trim().toLowerCase().pipe(z.email(MAIL_INVALIDO).max(254));
const ingresoSchema = z.object({ mail: mailSchema, codigo: z.string().max(20) });

export async function pedirCodigoAdmin(mail: unknown): Promise<Resultado> {
  const validado = z.object({ mail: mailSchema }).safeParse({ mail });
  if (!validado.success) {
    const campos = camposConError(validado.error);
    return { ok: false, error: campos.mail, campos };
  }
  try {
    await pedirCodigo(validado.data.mail);
  } catch (error) {
    registrarError(error);
    return { ok: false, error: "No pudimos mandar el código. Probá en unos minutos." };
  }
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
