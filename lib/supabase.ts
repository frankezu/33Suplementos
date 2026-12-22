import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { variableDeEntorno } from "@/lib/entorno";

let cliente: SupabaseClient | undefined;

/** Cliente de Supabase con la clave secreta. Solo se usa en el servidor. */
export function getSupabase(): SupabaseClient {
  cliente ??= createClient(
    variableDeEntorno("SUPABASE_URL"),
    variableDeEntorno("SUPABASE_SECRET_KEY"),
    { auth: { persistSession: false } },
  );
  return cliente;
}
