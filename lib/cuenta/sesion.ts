import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { conTope } from "@/lib/admin/con-tope";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { getConfig } from "@/lib/catalogo";
import { mailCodigoCliente, mailTopeDeCodigos } from "@/lib/cuenta/mail";
import { MARCA } from "@/lib/cuenta/marca";
import { registrarError } from "@/lib/cuenta/registrar";
import { variableDeEntorno } from "@/lib/entorno";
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

// Aparte del panel a propósito: otras tablas y otra cookie. Un error acá no abre el panel.

const COOKIE = "cuenta33";
const RUTA_COOKIE = "/";

const DIA_SEGUNDOS = 24 * 60 * 60;
/** Lo máximo que guardan los navegadores. Se renueva con el uso. */
const DURACION_SEGUNDOS = 400 * DIA_SEGUNDOS;
/** Con más que esto por delante, no hace falta renovarla. */
const SIN_RENOVAR_SEGUNDOS = 370 * DIA_SEGUNDOS;

/** Códigos por día, sumando a todos los clientes. Deja lugar en Resend para los demás mails. */
const TOPE_ENTRE_TODOS = 40;
const ENVIO_SIN_RESPUESTA = { ms: 8000, codigo: "código sin respuesta" };

const normalizar = (mail: string) => mail.trim().toLowerCase();

export type PedidoDeCodigo = "ok" | "hora" | "dia" | "total";
const RESPUESTAS: PedidoDeCodigo[] = ["ok", "hora", "dia", "total"];

/**
 * Envía el código, o dice a qué tope se llegó. Si no se pudo enviar, lanza, y ese código no cuenta: el
 * anterior, si lo hay, sigue sirviendo.
 */
export async function pedirCodigoCliente(mail: string): Promise<PedidoDeCodigo> {
  const para = normalizar(mail);
  const codigo = nuevoCodigo(6);
  const { data, error } = await getSupabase().rpc("pedir_codigo_cliente", {
    p_mail: para,
    p_codigo_hash: hash(codigo),
    p_tope_total: TOPE_ENTRE_TODOS,
  });
  if (error) throw errorDeBase("guardar el código", error);
  if (!RESPUESTAS.includes(data)) {
    throw errorDeBase("guardar el código", { code: "respuesta inesperada" });
  }
  if (data === "total") await avisarTope();
  if (data === "ok") {
    // Sin WhatsApp el mail va igual, sin ese link.
    const whatsapp = await getConfig().then((config) => config.whatsappTienda, () => "");
    const envio = enviarMail({ para, ...mailCodigoCliente(codigo, whatsapp) }).catch(
      async (error: unknown) => {
        await descartarCodigo(para, codigo).catch(registrarError);
        throw error;
      },
    );
    // Si no contesta, el código no se descarta: el mail puede llegar igual.
    await conTope(envio, ENVIO_SIN_RESPUESTA);
  }
  return data;
}

async function descartarCodigo(mail: string, codigo: string): Promise<void> {
  const { error } = await getSupabase()
    .from("cliente_codigos")
    .delete()
    .eq("mail", mail)
    .eq("codigo_hash", hash(codigo));
  if (error) throw errorDeBase("descartar el código", error);
}

/** Un mail por día, aunque se llegue al tope muchas veces: con la misma clave, Resend no lo repite. */
async function avisarTope(): Promise<void> {
  try {
    await conTope(
      enviarMail({
        para: variableDeEntorno("MAIL_AVISO"),
        ...mailTopeDeCodigos(TOPE_ENTRE_TODOS),
        clave: `tope-codigos-${new Date().toISOString().slice(0, 10)}`,
      }),
    );
  } catch (error) {
    registrarError(error);
  }
}

/** Si el código sirve, deja la cuenta iniciada en este equipo, en lugar de la que hubiera. */
export async function entrarCliente(mail: string, codigo: string): Promise<boolean> {
  const numeros = leerCodigo(codigo, 6);
  if (!numeros) return false;
  const token = nuevoToken();
  const { data, error } = await getSupabase().rpc("usar_codigo_cliente", {
    p_mail: normalizar(mail),
    p_codigo_hash: hash(numeros),
    p_token_hash: hash(token),
  });
  if (error) throw errorDeBase("comprobar el código", error);
  if (data !== true) return false;

  const anterior = await tokenDeEsteEquipo();
  await dejarCookies(token);
  // La nueva ya quedó abierta: si la anterior no se puede cerrar, se entra igual.
  if (anterior) await cerrar(anterior).catch(registrarError);
  return true;
}

export async function salirCliente(): Promise<void> {
  const token = await tokenDeEsteEquipo();
  // Primero las cookies: aunque falle la base, en este equipo la cuenta queda cerrada.
  await borrarCookies();
  if (token) await cerrar(token);
}

/** El mail comprobado de quien tiene la cuenta iniciada, o `null`. */
export async function leerCliente(): Promise<string | null> {
  return (await leerSesion())?.mail ?? null;
}

/**
 * Corre el vencimiento de una sesión que se está usando. No falla: es un extra de lo que se vino a
 * hacer. Solo desde una acción o una ruta: Next no deja escribir cookies al dibujar una página.
 */
export async function renovarCliente(): Promise<void> {
  try {
    const sesion = await leerSesion();
    if (!sesion) {
      const galletas = await cookies();
      if (galletas.get(MARCA) || galletas.get(COOKIE)) await borrarCookies();
      return;
    }
    if (sesion.vence - Date.now() >= SIN_RENOVAR_SEGUNDOS * 1000) return;
    const { error } = await getSupabase()
      .from("cliente_sesiones")
      .update({ vence_en: new Date(Date.now() + DURACION_SEGUNDOS * 1000).toISOString() })
      .eq("token_hash", hash(sesion.token));
    if (error) throw errorDeBase("renovar la sesión", error);
    await dejarCookies(sesion.token);
  } catch (error) {
    registrarError(error);
  }
}

/** Se lee una sola vez al dibujar una página. */
const leerSesion = cache(async () => {
  const token = await tokenDeEsteEquipo();
  if (!token) return null;
  const { data, error } = await getSupabase()
    .from("cliente_sesiones")
    .select("mail, vence_en")
    .eq("token_hash", hash(token))
    .maybeSingle();
  if (error) throw errorDeBase("leer la sesión", error);
  const vence = Date.parse(data?.vence_en);
  return data && vence > Date.now() ? { token, mail: data.mail as string, vence } : null;
});

async function tokenDeEsteEquipo(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && FORMA_TOKEN.test(token) ? token : null;
}

async function cerrar(token: string): Promise<void> {
  const { error } = await getSupabase()
    .from("cliente_sesiones")
    .delete()
    .eq("token_hash", hash(token));
  if (error) throw errorDeBase("cerrar la sesión", error);
}

async function dejarCookies(token: string): Promise<void> {
  const galletas = await cookies();
  const opciones = opcionesDeCookie(RUTA_COOKIE, DURACION_SEGUNDOS);
  galletas.set(COOKIE, token, opciones);
  galletas.set(MARCA, "1", { ...opciones, httpOnly: false });
}

async function borrarCookies(): Promise<void> {
  const galletas = await cookies();
  // Sin el mismo `path`, el navegador no las borra.
  galletas.delete({ name: COOKIE, path: RUTA_COOKIE });
  galletas.delete({ name: MARCA, path: RUTA_COOKIE });
}
