import "server-only";
import { ErrorParaMostrar, registrarError } from "@/lib/admin/accion";
import { conTope } from "@/lib/admin/con-tope";
import { errorDeBase } from "@/lib/admin/error-de-base";
import { mailCambioDeTienda } from "@/lib/admin/mail";
import { mailsAdmin } from "@/lib/admin/sesion";
import {
  cambioElWhatsapp,
  cambioLaCuenta,
  camposCambiados,
  CATEGORIA_REPETIDA,
  type CategoriaValidada,
} from "@/lib/admin/validaciones";
import { porOrden } from "@/lib/catalogo/orden";
import { type ConfigTienda, filaAConfig, filaSchema } from "@/lib/config";
import { enviarMail, type Mail } from "@/lib/mail";
import { getSupabase } from "@/lib/supabase";

const COLUMNAS: Record<keyof ConfigTienda, string> = {
  descuentoTransferencia: "descuento_transferencia",
  alias: "alias",
  cvu: "cvu",
  titular: "titular",
  direccionRetiro: "direccion_retiro",
  lugarRetiro: "lugar_retiro",
  whatsappTienda: "whatsapp_tienda",
  instagram: "instagram",
  linkMapa: "link_mapa",
  correoContacto: "correo_contacto",
};

const CUENTA_CAMBIADA =
  "Los datos para transferir cambiaron desde otro teléfono. Recargá la página.";

/**
 * A diferencia de la tienda, sin datos es un error: un formulario vacío, al guardarlo,
 * borraría los de verdad.
 */
function aTienda(fila: unknown, accion: string): ConfigTienda {
  if (!filaSchema.safeParse(fila).success) {
    throw errorDeBase(accion, { code: fila ? "fila inválida" : "sin fila" });
  }
  return filaAConfig(fila);
}

export async function leerTienda(): Promise<ConfigTienda> {
  const { data, error } = await getSupabase().from("config").select("*").eq("id", 1).maybeSingle();
  if (error) throw errorDeBase("leer los datos de la tienda", error);
  return aTienda(data, "leer los datos de la tienda");
}

/**
 * `antes` es lo que el formulario cree que hay en la base. Se escribe solo lo que es distinto de
 * eso, para no pisar lo que se haya guardado desde otro teléfono; y si la cuenta en la base ya es
 * otra, no se guarda nada. Devuelve cómo quedó. Si cambia la cuenta o el WhatsApp, avisa por mail.
 */
export async function guardarTienda(
  t: ConfigTienda,
  antes: ConfigTienda,
  mail: string,
): Promise<ConfigTienda> {
  const cambiados = camposCambiados(antes, t);
  if (cambiados.length === 0) {
    const actual = await leerTienda();
    if (cambioLaCuenta(antes, actual)) throw new ErrorParaMostrar(CUENTA_CAMBIADA);
    return actual;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("config")
    .update(Object.fromEntries(cambiados.map((campo) => [COLUMNAS[campo], t[campo]])))
    .eq("id", 1)
    .eq("alias", antes.alias)
    .eq("cvu", antes.cvu)
    .eq("titular", antes.titular)
    .select("*");
  if (error) throw errorDeBase("guardar los datos de la tienda", error);

  if (data.length === 0) {
    const fila = await supabase.from("config").select("id").eq("id", 1).maybeSingle();
    if (fila.error) throw errorDeBase("guardar los datos de la tienda", fila.error);
    if (!fila.data) throw errorDeBase("guardar los datos de la tienda", { code: "sin fila" });
    throw new ErrorParaMostrar(CUENTA_CAMBIADA);
  }

  const guardada = aTienda(data[0], "leer lo que se guardó");
  const cuenta = cambioLaCuenta(antes, t) ? guardada : null;
  const whatsapp = cambioElWhatsapp(antes, t) ? guardada.whatsappTienda : null;
  if (cuenta || whatsapp) await avisarATodos(mailCambioDeTienda({ cuenta, whatsapp, quien: mail }));
  return guardada;
}

/**
 * Se espera a que salgan: en Netlify, lo que queda pendiente se corta. Van a la vez, para que uno
 * trabado no deje a los demás sin aviso. El cambio ya está guardado, así que un mail que falla
 * solo queda en el log.
 */
async function avisarATodos(aviso: Mail) {
  await Promise.all(
    mailsAdmin().map((para) => conTope(enviarMail({ para, ...aviso })).catch(registrarError)),
  );
}

export type CategoriaAdmin = {
  id: number;
  nombre: string;
  orden: number | null;
  gramosScoop: number | null;
};

type FilaCategoria = {
  id: number;
  nombre: string;
  orden: number | null;
  gramos_scoop: number | null;
};

/** En el orden de la tienda. */
export async function listarCategorias(): Promise<CategoriaAdmin[]> {
  const { data, error } = await getSupabase()
    .from("categorias")
    .select("id, nombre, orden, gramos_scoop");
  if (error) throw errorDeBase("leer las categorías", error);
  return (data as FilaCategoria[])
    .map(({ gramos_scoop, ...categoria }) => ({ ...categoria, gramosScoop: gramos_scoop }))
    .sort(porOrden);
}

const claveDeNombre = (nombre: string) =>
  nombre.trim().replace(/\s+/g, " ").toLocaleLowerCase("es");

/** La base solo frena el nombre idéntico: "proteína" y "Proteína" las dejaría pasar. */
async function frenarRepetidas(nuevas: CategoriaValidada[]): Promise<void> {
  if (nuevas.length === 0) return;
  const { data, error } = await getSupabase().from("categorias").select("nombre");
  if (error) throw errorDeBase("leer las categorías", error);
  const claves = new Set(data.map(({ nombre }) => claveDeNombre(nombre)));
  for (const { nombre } of nuevas) {
    if (claves.has(claveDeNombre(nombre))) throw new ErrorParaMostrar(CATEGORIA_REPETIDA);
    claves.add(claveDeNombre(nombre));
  }
}

/** Sin id crea una; con id cambia su orden y sus gramos. */
async function guardarCategoria(c: CategoriaValidada): Promise<void> {
  const tabla = getSupabase().from("categorias");
  const cambios = { orden: c.orden, gramos_scoop: c.gramosScoop };

  if (c.id === null) {
    const { error } = await tabla.insert({ nombre: c.nombre, ...cambios });
    if (error?.code === "23505") throw new ErrorParaMostrar(CATEGORIA_REPETIDA);
    if (error) throw errorDeBase("guardar la categoría", error);
    return;
  }

  const { data, error } = await tabla.update(cambios).eq("id", c.id).select("id");
  if (error) throw errorDeBase("guardar la categoría", error);
  if (data.length === 0) {
    throw new ErrorParaMostrar("Esa categoría ya no existe. Recargá la página.");
  }
}

/**
 * Una por una, y si una falla no sigue: reintentar es seguro. El nombre repetido, que es el error
 * más probable, se revisa antes de escribir. Las nuevas van al final por lo mismo: crear es lo
 * único que no se puede repetir.
 */
export async function guardarCategorias(lista: CategoriaValidada[]): Promise<void> {
  const nuevas = lista.filter(({ id }) => id === null);
  await frenarRepetidas(nuevas);
  for (const categoria of [...lista.filter(({ id }) => id !== null), ...nuevas]) {
    await guardarCategoria(categoria);
  }
}
