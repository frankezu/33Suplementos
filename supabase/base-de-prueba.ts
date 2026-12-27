// Solo para tests: un Postgres en memoria con las mismas migraciones que se pegan en Supabase.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

// Lo que Supabase ya trae y las migraciones dan por hecho.
const SUPABASE = `
  create role anon;
  create role authenticated;
  create role service_role bypassrls;
  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
`;

const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), "utf8");

/** `hasta`: nombre de la última migración que corre. Sin él, todas. */
export async function crearBase(hasta?: string): Promise<PGlite> {
  const [esquema, ...resto] = readdirSync(new URL("./migrations/", import.meta.url))
    .filter((nombre) => nombre.endsWith(".sql"))
    .sort();
  if (hasta && hasta !== esquema && !resto.includes(hasta)) {
    throw new Error(`No existe la migración ${hasta}`);
  }
  const siguientes = resto.filter((nombre) => !hasta || nombre <= hasta);

  const db = new PGlite();
  await db.exec(SUPABASE);
  await db.exec(leer(`./migrations/${esquema}`));
  // El seed va apenas están las tablas: hay migraciones que completan datos ya cargados.
  await db.exec(leer("./seed.sql"));
  for (const nombre of siguientes) await db.exec(leer(`./migrations/${nombre}`));
  return db;
}

/** Guarda un pedido como lo hace la tienda, con `crear_pedido`, y devuelve su número. */
export async function crearPedidoDePrueba(
  db: PGlite,
  items: [varianteId: number, cantidad: number][],
): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    `with lineas as (
       select v.id as variante_id, m.nombre as marca, p.submarca, p.nombre, v.sabor, v.tamano,
              (i.item ->> 1)::integer as cantidad,
              coalesce(v.precio_oferta, v.precio) as precio_unitario,
              coalesce(v.precio_oferta, v.precio) * (i.item ->> 1)::integer as subtotal
       from jsonb_array_elements($1::jsonb) as i (item)
       join variantes v on v.id = (i.item ->> 0)::bigint
       join productos p on p.id = v.producto_id
       join marcas m on m.id = p.marca_id
     )
     select crear_pedido(
       '{"mail":"cliente@example.com","nombre":"Cliente de Prueba",
         "whatsapp":"5491100000000","dni":"12345678"}'::jsonb,
       jsonb_build_object('resumen', 'Pedido de prueba', 'subtotal', sum(subtotal),
                          'descuento', 0, 'total', sum(subtotal)),
       jsonb_agg(to_jsonb(lineas))
     ) as id
     from lineas`,
    [JSON.stringify(items)],
  );
  return Number(rows[0].id);
}
