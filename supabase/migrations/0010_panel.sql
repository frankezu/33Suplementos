-- Panel de administración: ingreso con código por mail, guardar productos y permisos.
-- Se pega completo en el SQL Editor, después de 0009. Repetirlo no cambia nada.

-- Códigos: vencen a los 10 minutos, 5 intentos cada uno, 5 pedidos por hora. Solo vale el último.
create table if not exists admin_codigos (
  id bigint generated always as identity primary key,
  mail text not null,
  codigo_hash text not null,
  intentos integer not null default 0,
  usado boolean not null default false,
  creado_en timestamptz not null default now()
);
-- Se guarda el hash del token, nunca el token.
create table if not exists admin_sesiones (
  token_hash text primary key,
  mail text not null,
  creado_en timestamptz not null default now(),
  vence_en timestamptz not null default now() + interval '30 days'
);
alter table admin_codigos enable row level security;
alter table admin_sesiones enable row level security;

create or replace function pedir_codigo(p_mail text, p_codigo_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_mail));
  delete from public.admin_codigos where creado_en < now() - interval '1 day';
  if (select count(*) from public.admin_codigos
      where mail = p_mail and creado_en > now() - interval '1 hour') >= 5 then
    return false;
  end if;
  insert into public.admin_codigos (mail, codigo_hash) values (p_mail, p_codigo_hash);
  return true;
end;
$$;

create or replace function usar_codigo(p_mail text, p_codigo_hash text, p_token_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  v_ok boolean;
begin
  update public.admin_codigos c
  set intentos = c.intentos + 1, usado = (c.codigo_hash = p_codigo_hash)
  where c.id = (select max(u.id) from public.admin_codigos u where u.mail = p_mail)
    and not c.usado and c.intentos < 5 and c.creado_en > now() - interval '10 minutes'
  returning c.usado into v_ok;
  if v_ok is not true then
    return false;
  end if;
  delete from public.admin_sesiones where vence_en < now();
  insert into public.admin_sesiones (token_hash, mail) values (p_token_hash, p_mail);
  return true;
end;
$$;

-- Diferible: se revisa al terminar la sentencia y no fila por fila, así dos opciones pueden
-- intercambiar el sabor o el tamaño.
alter table variantes drop constraint if exists variantes_producto_id_sabor_tamano_key;
alter table variantes add constraint variantes_producto_id_sabor_tamano_key
  unique nulls not distinct (producto_id, sabor, tamano) deferrable initially immediate;

-- Producto y opciones en una sola transacción. En las opciones que ya existen no toca el stock.
-- Al crear rechaza un producto repetido (PR001): si se corta la señal y se vuelve a guardar,
-- no queda dos veces.
create or replace function guardar_producto(p_producto jsonb, p_variantes jsonb)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  v_id bigint := (p_producto ->> 'id')::bigint;
  v_marca_id bigint;
  v_cambiadas integer;
begin
  -- Dos guardados a la vez de la misma marca van de a uno.
  perform pg_advisory_xact_lock(hashtext(lower(trim(p_producto ->> 'marca'))));

  select m.id into v_marca_id from public.marcas m
  where lower(trim(m.nombre)) = lower(trim(p_producto ->> 'marca'));
  if not found then
    insert into public.marcas (nombre) values (p_producto ->> 'marca') returning id into v_marca_id;
  end if;

  if v_id is null then
    if exists (select 1 from public.productos p
      where p.marca_id = v_marca_id
        and lower(trim(coalesce(p.submarca, ''))) =
          lower(trim(coalesce(p_producto ->> 'submarca', '')))
        and lower(trim(p.nombre)) = lower(trim(p_producto ->> 'nombre'))) then
      raise exception 'Producto repetido' using errcode = 'PR001';
    end if;
    insert into public.productos
      (marca_id, submarca, nombre, categoria_id, descripcion, imagen, gramos_scoop, activo)
    values (v_marca_id, p_producto ->> 'submarca', p_producto ->> 'nombre',
      (p_producto ->> 'categoria_id')::bigint, p_producto ->> 'descripcion',
      p_producto ->> 'imagen', (p_producto ->> 'gramos_scoop')::numeric,
      (p_producto ->> 'activo')::boolean)
    returning id into v_id;
  else
    update public.productos set
      marca_id = v_marca_id, submarca = p_producto ->> 'submarca', nombre = p_producto ->> 'nombre',
      categoria_id = (p_producto ->> 'categoria_id')::bigint,
      descripcion = p_producto ->> 'descripcion', imagen = p_producto ->> 'imagen',
      gramos_scoop = (p_producto ->> 'gramos_scoop')::numeric,
      activo = (p_producto ->> 'activo')::boolean
    where id = v_id;
    if not found then raise exception 'El producto no existe'; end if;
  end if;

  update public.variantes v set
    sabor = d.sabor, tamano = d.tamano, gramos = d.gramos, precio = d.precio,
    precio_oferta = d.precio_oferta, imagen = d.imagen, activo = d.activo
  from jsonb_to_recordset(p_variantes) as d (id bigint, sabor text, tamano text, gramos integer,
    precio integer, precio_oferta integer, imagen text, activo boolean)
  where v.id = d.id and v.producto_id = v_id;
  get diagnostics v_cambiadas = row_count;
  if v_cambiadas <> (select count(*) from jsonb_array_elements(p_variantes) e where e ->> 'id' is not null) then
    raise exception 'Hay una opción de otro producto';
  end if;

  insert into public.variantes
    (producto_id, sabor, tamano, gramos, precio, precio_oferta, stock, imagen, activo)
  select v_id, d.sabor, d.tamano, d.gramos, d.precio, d.precio_oferta, d.stock, d.imagen, d.activo
  from jsonb_to_recordset(p_variantes) as d (id bigint, sabor text, tamano text, gramos integer,
    precio integer, precio_oferta integer, stock integer, imagen text, activo boolean)
  where d.id is null;

  if not exists (select 1 from public.variantes where producto_id = v_id) then
    raise exception 'El producto no tiene opciones';
  end if;
  return v_id;
end;
$$;

revoke execute on function pedir_codigo (text, text) from public, anon, authenticated;
revoke execute on function usar_codigo (text, text, text) from public, anon, authenticated;
revoke execute on function guardar_producto (jsonb, jsonb) from public, anon, authenticated;
grant execute on function pedir_codigo (text, text) to service_role;
grant execute on function usar_codigo (text, text, text) to service_role;
grant execute on function guardar_producto (jsonb, jsonb) to service_role;

-- Ningún permiso para borrar productos, pedidos ni clientes. Primero se quita lo que Supabase
-- pudiera haber dado de más; va antes de los grant porque también se lleva los de columna.
revoke delete, truncate
  on marcas, categorias, productos, variantes, clientes, pedidos, pedido_items, config
  from service_role;
revoke update on marcas, categorias, pedidos, pedido_items from service_role;

grant select, insert, update, delete on admin_codigos to service_role;
grant select, insert, delete on admin_sesiones to service_role;
grant insert (nombre) on marcas to service_role;
grant insert (nombre, orden, gramos_scoop), update (orden, gramos_scoop) on categorias to service_role;
grant insert, update on productos, variantes to service_role;
grant update on config to service_role;
grant update (estado, notas) on pedidos to service_role;
grant update (descontado) on pedido_items to service_role;

-- Fotos de hasta 3 MB.
update storage.buckets
set file_size_limit = 3145728,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
where id = 'productos';
