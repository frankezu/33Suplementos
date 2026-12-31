import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { mailCodigo } from "@/lib/admin/mail";
import {
  FORMA_TOKEN,
  hash,
  leerCodigo,
  nuevoCodigo,
  nuevoToken,
  opcionesDeCookie,
} from "@/lib/ingreso/codigo";
import { enviarMail } from "@/lib/mail";
import { getSupabase } from "@/lib/supabase";

const COOKIE = "panel33";
const RUTA_COOKIE = "/admin";
const DURACION_SEGUNDOS = 30 * 24 * 60 * 60;

const normalizar = (mail: string) => mail.trim().toLowerCase();

/** Los mails que pueden entrar, separados por coma en `ADMIN_MAILS`. */
export function mailsAdmin(): string[] {
  return (process.env.ADMIN_MAILS ?? "").split(",").map(normalizar).filter(Boolean);
}

export function panelActivo(): boolean {
  return mailsAdmin().length > 0 && !!process.env.RESEND_API_KEY && !!process.env.MAIL_FROM;
}

/** Con un mail que no está en la lista no hace nada, y quien lo pide no se entera. */
export async function pedirCodigo(mail: string): Promise<void> {
  const para = normalizar(mail);
  if (!mailsAdmin().includes(para)) return;
  const codigo = nuevoCodigo(8);
  const { data, error } = await getSupabase().rpc("pedir_codigo", {
    p_mail: para,
    p_codigo_hash: hash(codigo),
  });
  if (error) throw errorDeBase("guardar el código", error);
  // `false`: ya pidió los de esta hora.
  if (data !== true) return;
  await enviarMail({ para, ...mailCodigo(codigo) });
}

/**
 * Si el código sirve, abre la sesión y deja la cookie en este teléfono. Con un mail que no está en
 * la lista consulta igual, con un hash que no puede servir: si no, la demora diría quién administra.
 */
export async function entrar(mail: string, codigo: string): Promise<boolean> {
  const para = normalizar(mail);
  const numeros = leerCodigo(codigo, 8);
  if (!numeros) return false;
  const autorizado = mailsAdmin().includes(para);
  const token = nuevoToken();
  const { data, error } = await getSupabase().rpc("usar_codigo", {
    p_mail: para,
    p_codigo_hash: autorizado ? hash(numeros) : nuevoToken(),
    p_token_hash: hash(token),
  });
  if (error) throw errorDeBase("comprobar el código", error);
  if (data !== true || !autorizado) return false;
  (await cookies()).set(COOKIE, token, opcionesDeCookie(RUTA_COOKIE, DURACION_SEGUNDOS));
  return true;
}

export async function salir(): Promise<void> {
  const galletas = await cookies();
  const token = galletas.get(COOKIE)?.value;
  // Primero la cookie: aunque falle la base, este teléfono queda afuera.
  // Sin el mismo `path`, el navegador no la borra.
  galletas.delete({ name: COOKIE, path: RUTA_COOKIE });
  if (!token || !FORMA_TOKEN.test(token)) return;
  const { error } = await getSupabase()
    .from("admin_sesiones")
    .delete()
    .eq("token_hash", hash(token));
  if (error) throw errorDeBase("cerrar la sesión", error);
}

/**
 * Cierra las sesiones de todos los que entran al panel, menos la de este equipo. Devuelve cuántas
 * cerró, sin contar las que ya habían vencido.
 */
export async function cerrarDemasSesiones(): Promise<number> {
  const token = (await cookies()).get(COOKIE)?.value;
  // Sin saber cuál es la de este equipo, se cerrarían todas.
  if (!token || !FORMA_TOKEN.test(token)) {
    throw errorDeBase("cerrar las demás sesiones", { code: "sin sesión" });
  }
  const { data, error } = await getSupabase()
    .from("admin_sesiones")
    .delete()
    .neq("token_hash", hash(token))
    .select("vence_en");
  if (error) throw errorDeBase("cerrar las demás sesiones", error);
  return data.filter(({ vence_en }) => Date.parse(vence_en) > Date.now()).length;
}

/** El mail de quien tiene la sesión abierta, o `null`. Se lee una sola vez por pedido. */
export const leerAdmin = cache(async (): Promise<string | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !FORMA_TOKEN.test(token)) return null;
  const { data, error } = await getSupabase()
    .from("admin_sesiones")
    .select("mail, vence_en")
    .eq("token_hash", hash(token))
    .maybeSingle();
  if (error) throw errorDeBase("leer la sesión", error);
  if (!data || !(Date.parse(data.vence_en) > Date.now())) return null;
  // Sacar un mail de la lista lo deja afuera aunque tenga la sesión abierta.
  return mailsAdmin().includes(data.mail) ? data.mail : null;
});

export async function exigirAdmin(): Promise<string> {
  const mail = await leerAdmin();
  if (!mail) redirect("/admin/entrar");
  return mail;
}
