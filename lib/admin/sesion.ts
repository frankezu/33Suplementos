import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { mailCodigo } from "@/lib/admin/mail";
import { enviarMail } from "@/lib/mail";
import { getSupabase } from "@/lib/supabase";

const COOKIE = "panel33";
const RUTA_COOKIE = "/admin";
const DURACION_SEGUNDOS = 30 * 24 * 60 * 60;
/** 32 bytes en hexadecimal. */
const FORMA_TOKEN = /^[0-9a-f]{64}$/;

const hash = (texto: string) => createHash("sha256").update(texto).digest("hex");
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
  const codigo = String(randomInt(100_000_000)).padStart(8, "0");
  const { data, error } = await getSupabase().rpc("pedir_codigo", {
    p_mail: para,
    p_codigo_hash: hash(codigo),
  });
  if (error) throw errorDeBase("guardar el código", error);
  // `false`: ya pidió los de esta hora.
  if (data !== true) return;
  await enviarMail({ para, ...mailCodigo(codigo) });
}

/** Si el código sirve, abre la sesión y deja la cookie en este teléfono. */
export async function entrar(mail: string, codigo: string): Promise<boolean> {
  const para = normalizar(mail);
  const numeros = codigo.replace(/\s/g, "");
  if (!/^\d{8}$/.test(numeros) || !mailsAdmin().includes(para)) return false;
  const token = randomBytes(32).toString("hex");
  const { data, error } = await getSupabase().rpc("usar_codigo", {
    p_mail: para,
    p_codigo_hash: hash(numeros),
    p_token_hash: hash(token),
  });
  if (error) throw errorDeBase("comprobar el código", error);
  if (data !== true) return false;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: RUTA_COOKIE,
    maxAge: DURACION_SEGUNDOS,
    secure: process.env.NODE_ENV === "production",
  });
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
