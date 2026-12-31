import "server-only";
import { createHmac } from "node:crypto";
import { isIPv4 } from "node:net";
import { headers } from "next/headers";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { variableDeEntorno } from "@/lib/entorno";
import { getSupabase } from "@/lib/supabase";

/** Desde dónde se conecta: la dirección o, en IPv6, su red, porque cada casa tiene millones. */
export function redDe(ip: string): string {
  const v4 = ip.slice(ip.lastIndexOf(":") + 1);
  if (isIPv4(v4)) return v4;
  const [antes, despues] = ip.toLowerCase().split("::");
  const grupos = antes ? antes.split(":") : [];
  if (despues !== undefined) {
    const finales = despues ? despues.split(":") : [];
    while (grupos.length + finales.length < 8) grupos.push("0");
    grupos.push(...finales);
  }
  return grupos.slice(0, 4).map((grupo) => grupo.replace(/^0+(?=.)/, "")).join(":");
}

/** La red de quien hace el pedido. Sin el dato, todos cuentan juntos: nunca se deja sin límite. */
export async function conexion(): Promise<string> {
  // El único encabezado que garantiza Netlify. Los demás los puede inventar cualquiera.
  const ip = (await headers()).get("x-nf-client-connection-ip")?.trim();
  return ip ? redDe(ip) : "desconocida";
}

/**
 * `false` si `quien` ya hizo eso `tope` veces en los últimos `minutos` (un día como mucho). En la
 * base queda una huella, no el mail ni la dirección. Si falla la base, lanza.
 */
export async function permitir(
  que: string,
  quien: string,
  tope: number,
  minutos: number,
): Promise<boolean> {
  const huella = createHmac("sha256", variableDeEntorno("SUPABASE_SECRET_KEY"))
    .update(quien)
    .digest("hex");
  const { data, error } = await getSupabase().rpc("permitir", {
    p_clave: `${que}:${huella}`,
    p_tope: tope,
    p_minutos: minutos,
  });
  if (error) throw errorDeBase("revisar el tope", error);
  return data === true;
}
