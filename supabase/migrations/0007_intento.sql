-- Evita pedidos repetidos: si se corta la conexión y el cliente vuelve a confirmar la misma
-- compra, crear_pedido devuelve el pedido que ya estaba guardado.
-- Se pega completo en el SQL Editor. Repetirlo no cambia nada. La tienda funciona con o sin
-- esta migración, pero sin ella los pedidos se pueden repetir.

-- Lo genera el navegador, uno por compra. Vacío en los pedidos anteriores.
alter table pedidos add column if not exists intento uuid unique;

comment on column pedidos.intento is
  'Identifica la compra para no guardarla dos veces. Lo completa la tienda: no se toca.';

-- Igual que en 0001, más el intento. Conserva los permisos que ya tenía.
create or replace function crear_pedido(p_cliente jsonb, p_pedido jsonb, p_items jsonb)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_intento uuid := (p_pedido ->> 'intento')::uuid;
  v_cliente_id bigint;
  v_pedido_id bigint;
begin
  select p.id into v_pedido_id from public.pedidos p where p.intento = v_intento;
  if found then
    return v_pedido_id;
  end if;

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
    (cliente_id, nombre, whatsapp, dni, resumen, subtotal, descuento, total, medio, intento)
  values (
    v_cliente_id,
    p_cliente ->> 'nombre',
    p_cliente ->> 'whatsapp',
    p_cliente ->> 'dni',
    p_pedido ->> 'resumen',
    (p_pedido ->> 'subtotal')::integer,
    (p_pedido ->> 'descuento')::integer,
    (p_pedido ->> 'total')::integer,
    'transferencia',
    v_intento
  )
  on conflict (intento) do nothing
  returning id into v_pedido_id;

  -- Los dos envíos llegaron a la vez y el otro se guardó primero.
  if v_pedido_id is null then
    select p.id into strict v_pedido_id from public.pedidos p where p.intento = v_intento;
    return v_pedido_id;
  end if;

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
