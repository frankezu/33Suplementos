import "server-only";
import { registrarError } from "@/lib/admin/accion";
import { conTope } from "@/lib/admin/con-tope";
import { mailsAdmin } from "@/lib/admin/sesion";
import { enviarMail, type Mail } from "@/lib/mail";

/**
 * Un mail a todos los que entran al panel. Se espera a que salgan: en Netlify, lo que queda
 * pendiente se corta. Van a la vez, para que uno trabado no deje a los demás sin aviso. Lo que se
 * avisa ya pasó, así que un mail que falla solo queda en el log.
 */
export async function avisarATodos(aviso: Mail): Promise<void> {
  await Promise.all(
    mailsAdmin().map((para) => conTope(enviarMail({ para, ...aviso })).catch(registrarError)),
  );
}
