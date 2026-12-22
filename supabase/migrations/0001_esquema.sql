-- Esquema inicial de la tienda.
-- Se pega completo en el SQL Editor de Supabase, una sola vez.

create type medio_pago as enum ('transferencia');
create type estado_pedido as enum ('pendiente de pago', 'pagado', 'retirado', 'cancelado');

-- Catálogo -------------------------------------------------------------------

create table marcas (
  id bigint generated always as identity primary key,
  nombre text not null unique
);

create table categorias (
  id bigint generated always as identity primary key,
  nombre text not null unique
);

create table productos (
  id bigint generated always as identity primary key,
  marca_id bigint not null references marcas (id) on delete restrict,
  submarca text,
  nombre text not null,
  categoria_id bigint not null references categorias (id) on delete restrict,
  descripcion text not null default '',
  imagen text,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

comment on column productos.submarca is 'Línea de la marca (opcional).';
comment on column productos.activo is 'En false se ocultan todas sus variantes.';

-- El id de la variante es el que usan la tienda, el carrito y los pedidos.
create table variantes (
  id bigint generated always as identity primary key,
  producto_id bigint not null references productos (id) on delete restrict,
  sabor text,
  tamano text,
  precio integer not null check (precio > 0),
  precio_oferta integer check (precio_oferta > 0),
  stock integer not null default 0 check (stock >= 0),
  imagen text,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  unique nulls not distinct (producto_id, sabor, tamano)
);

comment on column variantes.precio is 'En pesos, sin centavos.';
comment on column variantes.precio_oferta is 'Opcional. Solo se aplica si es menor que el precio.';
comment on column variantes.stock is 'Se actualiza a mano: la tienda nunca lo modifica.';
comment on column variantes.imagen is 'Opcional. Si está vacía se usa la del producto.';

-- Ventas ---------------------------------------------------------------------

create table clientes (
  id bigint generated always as identity primary key,
  mail text not null unique check (mail = lower(mail)),
  nombre text not null,
  whatsapp text not null check (whatsapp ~ '^[0-9]+$'),
  dni text not null check (dni ~ '^[0-9]+$'),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Nombre, whatsapp y dni son una copia de los datos usados en esa compra.
create table pedidos (
  id bigint generated always as identity primary key,
  cliente_id bigint not null references clientes (id) on delete restrict,
  creado_en timestamptz not null default now(),
  nombre text not null,
  whatsapp text not null,
  dni text not null,
  resumen text not null,
  subtotal integer not null,
  descuento integer not null,
  total integer not null,
  medio medio_pago not null,
  estado estado_pedido not null default 'pendiente de pago',
  notas text
);

create index pedidos_cliente_id_idx on pedidos (cliente_id);

-- Marca, nombre, sabor, etc. son una copia de la variante al momento de la venta.
create table pedido_items (
  id bigint generated always as identity primary key,
  pedido_id bigint not null references pedidos (id) on delete restrict,
  variante_id bigint not null references variantes (id) on delete restrict,
  marca text not null,
  submarca text,
  nombre text not null,
  sabor text,
  tamano text,
  cantidad integer not null check (cantidad > 0),
  precio_unitario integer not null,
  subtotal integer not null
);

-- Configuración --------------------------------------------------------------

create table config (
  id integer primary key default 1 check (id = 1),
  descuento_transferencia integer not null default 0
    check (descuento_transferencia between 0 and 100),
  alias text not null default '',
  cvu text not null default '',
  titular text not null default '',
  direccion_retiro text not null default '',
  horario_retiro text not null default '',
  whatsapp_tienda text not null default ''
);

-- Registrar una compra -------------------------------------------------------

-- Guarda cliente, pedido e ítems en una sola transacción y devuelve el número
-- de pedido. No calcula precios: recibe lo que ya calculó el servidor.
create function crear_pedido(p_cliente jsonb, p_pedido jsonb, p_items jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_cliente_id bigint;
  v_pedido_id bigint;
begin
  insert into public.clientes as c (mail, nombre, whatsapp, dni)
  values (
    p_cliente ->> 'mail',
    p_cliente ->> 'nombre',
    p_cliente ->> 'whatsapp',
    p_cliente ->> 'dni'
  )
  on conflict (mail) do update
    set nombre = excluded.nombre,
        whatsapp = excluded.whatsapp,
        dni = excluded.dni,
        actualizado_en = now()
  returning c.id into v_cliente_id;

  insert into public.pedidos
    (cliente_id, nombre, whatsapp, dni, resumen, subtotal, descuento, total, medio)
  values (
    v_cliente_id,
    p_cliente ->> 'nombre',
    p_cliente ->> 'whatsapp',
    p_cliente ->> 'dni',
    p_pedido ->> 'resumen',
    (p_pedido ->> 'subtotal')::integer,
    (p_pedido ->> 'descuento')::integer,
    (p_pedido ->> 'total')::integer,
    'transferencia'
  )
  returning id into v_pedido_id;

  insert into public.pedido_items
    (pedido_id, variante_id, marca, submarca, nombre, sabor, tamano,
     cantidad, precio_unitario, subtotal)
  select v_pedido_id, i.variante_id, i.marca, i.submarca, i.nombre, i.sabor, i.tamano,
         i.cantidad, i.precio_unitario, i.subtotal
  from jsonb_to_recordset(p_items) as i (
    variante_id bigint,
    marca text,
    submarca text,
    nombre text,
    sabor text,
    tamano text,
    cantidad integer,
    precio_unitario integer,
    subtotal integer
  );

  if not found then
    raise exception 'El pedido no tiene ítems';
  end if;

  return v_pedido_id;
end;
$$;

-- Seguridad ------------------------------------------------------------------

-- RLS activado y sin políticas: con la clave pública no se puede leer ni
-- escribir nada. La tienda entra solo desde el servidor, con la clave secreta.
alter table marcas enable row level security;
alter table categorias enable row level security;
alter table productos enable row level security;
alter table variantes enable row level security;
alter table clientes enable row level security;
alter table pedidos enable row level security;
alter table pedido_items enable row level security;
alter table config enable row level security;

revoke execute on function crear_pedido (jsonb, jsonb, jsonb) from public, anon, authenticated;

-- Supabase ya no da permisos automáticos sobre las tablas nuevas: se otorga al
-- servidor (service_role, el rol de la clave secreta) solo lo que usa la tienda.
grant select on marcas, categorias, productos, variantes, config to service_role;
grant select, insert, update on clientes to service_role;
grant select, insert on pedidos, pedido_items to service_role;
grant execute on function crear_pedido (jsonb, jsonb, jsonb) to service_role;

-- Fotos ----------------------------------------------------------------------

-- Bucket público de lectura. Las fotos se suben desde el panel de Supabase.
insert into storage.buckets (id, name, public)
values ('productos', 'productos', true);
