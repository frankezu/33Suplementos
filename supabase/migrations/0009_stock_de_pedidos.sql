-- El stock sigue al pedido: al pasar a "pagado" o "retirado" baja solo, una única vez. Al cancelar
-- o volver a "pendiente de pago", devuelve lo mismo que había bajado.
-- Se pega completo en el SQL Editor. Repetirlo no cambia nada. Desde ese momento vale también para
-- los cambios hechos en el editor de tablas: el stock de un pedido ya no se baja a mano.

alter table pedidos add column if not exists stock_descontado boolean not null default false;
alter table pedido_items
  add column if not exists descontado integer not null default 0 check (descontado >= 0);

-- En los pedidos cobrados antes de esto, el stock ya se bajó a mano: se anota como bajado entero.
-- Así no vuelve a bajar, y si se cancelan vuelve. Los ítems van primero: miran `stock_descontado`.
update pedido_items i set descontado = i.cantidad
from pedidos p
where p.id = i.pedido_id and p.estado in ('pagado', 'retirado') and not p.stock_descontado;

update pedidos set stock_descontado = true
where estado in ('pagado', 'retirado') and not stock_descontado;

comment on column variantes.stock is
  'Baja solo al marcar un pedido pagado o retirado y vuelve si se cancela. Al reponer, se corrige a mano.';
comment on column pedidos.stock_descontado is 'Lo completa la base: no se toca.';
comment on column pedido_items.descontado is
  'Cuánto bajó del stock. Menor que la cantidad: no alcanzaba. Lo completa la base.';

create or replace function mover_stock_del_pedido()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_vendido boolean := new.estado in ('pagado', 'retirado');
  v_item record;
  v_stock integer;
  v_baja integer;
begin
  if v_vendido = old.stock_descontado then
    return new;
  end if;

  for v_item in
    select i.id, i.variante_id, i.cantidad, i.descontado
    from public.pedido_items i
    where i.pedido_id = new.id
    order by i.variante_id, i.id
  loop
    select v.stock into v_stock from public.variantes v where v.id = v_item.variante_id for update;
    v_baja := case when v_vendido then least(v_item.cantidad, v_stock) else 0 end;
    update public.variantes set stock = v_stock + v_item.descontado - v_baja
    where id = v_item.variante_id;
    update public.pedido_items set descontado = v_baja where id = v_item.id;
  end loop;

  new.stock_descontado := v_vendido;
  return new;
end;
$$;

revoke execute on function mover_stock_del_pedido () from public, anon, authenticated;

create or replace trigger pedidos_mueven_stock
before update of estado on pedidos
for each row when (old.estado is distinct from new.estado)
execute function mover_stock_del_pedido();
