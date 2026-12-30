-- Fotos extra de cada producto: se ven en su página, después de la principal.
-- Se pega completo en el SQL Editor, después de 0010. Repetirlo no cambia nada. Desde acá no hay que
-- volver a ejecutar 0010: trae la versión anterior de guardar_producto.

alter table productos add column if not exists fotos text[] not null default '{}'
  constraint productos_fotos_maximo check (cardinality(fotos) <= 4);

comment on column productos.fotos is
  'Fotos extra, en orden. Se ven solo en la página del producto, después de la principal.';

-- Producto y opciones en una sola transacción. En las opciones que ya existen no toca el stock.
-- Al crear rechaza un producto repetido (PR001): si se corta la señal y se vuelve a guardar,
-- no queda dos veces.
create or replace function guardar_producto(p_producto jsonb, p_variantes jsonb)
returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  v_id bigint := (p_producto ->> 'id')::bigint;
  v_marca_id bigint;
  v_cambiadas integer;
  -- Null: la versión anterior del panel no envía fotos.
  v_fotos text[] := case when jsonb_typeof(p_producto -> 'fotos') = 'array' then array(
    select f.url
    from jsonb_array_elements_text(p_producto -> 'fotos') with ordinality as f (url, lugar)
    order by f.lugar
  ) end;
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
      (marca_id, submarca, nombre, categoria_id, descripcion, imagen, fotos, gramos_scoop, activo)
    values (v_marca_id, p_producto ->> 'submarca', p_producto ->> 'nombre',
      (p_producto ->> 'categoria_id')::bigint, p_producto ->> 'descripcion',
      p_producto ->> 'imagen', coalesce(v_fotos, '{}'),
      (p_producto ->> 'gramos_scoop')::numeric, (p_producto ->> 'activo')::boolean)
    returning id into v_id;
  else
    update public.productos set
      marca_id = v_marca_id, submarca = p_producto ->> 'submarca', nombre = p_producto ->> 'nombre',
      categoria_id = (p_producto ->> 'categoria_id')::bigint,
      descripcion = p_producto ->> 'descripcion', imagen = p_producto ->> 'imagen',
      fotos = coalesce(v_fotos, fotos),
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

revoke execute on function guardar_producto (jsonb, jsonb) from public, anon, authenticated;
grant execute on function guardar_producto (jsonb, jsonb) to service_role;
