-- Cuentas de clientes: ingreso con código por mail, topes de intentos y cancelar un pedido propio.
-- Se pega completo en el SQL Editor, después de 0011. Repetirlo no cambia nada.
-- Va antes de publicar la versión que la usa: sin la columna nueva, el panel no puede leer los pedidos.

-- Topes por conexión o por mail. La clave es una huella: no dice de quién es. Se borra al día.
create table if not exists limites (
  id bigint generated always as identity primary key,
  clave text not null,
  creado_en timestamptz not null default now()
);
create index if not exists limites_clave_idx on limites (clave, creado_en);

-- Códigos: vencen a los 10 minutos, 5 intentos cada uno. Solo vale el último.
create table if not exists cliente_codigos (
  id bigint generated always as identity primary key,
  mail text not null,
  codigo_hash text not null,
  intentos integer not null default 0,
  usado boolean not null default false,
  creado_en timestamptz not null default now()
);
-- Se guarda el hash del token, nunca el token. La tienda la renueva con el uso.
create table if not exists cliente_sesiones (
  token_hash text primary key,
  mail text not null,
  creado_en timestamptz not null default now(),
  vence_en timestamptz not null default now() + interval '400 days'
);
alter table limites enable row level security;
alter table cliente_codigos enable row level security;
alter table cliente_sesiones enable row level security;

alter table pedidos add column if not exists cancelado_por_cliente boolean not null default false;
comment on column pedidos.cancelado_por_cliente is
  'Lo canceló el cliente desde su cuenta. Lo completa la tienda: no se toca.';

-- `false`: esa clave ya llegó al tope en los últimos `p_minutos`. Lo que se frena no se anota.
create or replace function permitir(p_clave text, p_tope integer, p_minutos integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_clave));
  delete from public.limites where creado_en < now() - interval '1 day';
  if (select count(*) from public.limites
      where clave = p_clave and creado_en > now() - make_interval(mins => p_minutos)) >= p_tope then
    return false;
  end if;
  insert into public.limites (clave) values (p_clave);
  return true;
end;
$$;

-- 'ok', o el tope al que se llegó: 'hora' y 'dia' son de ese mail; 'total', de todos juntos.
create or replace function pedir_codigo_cliente(p_mail text, p_codigo_hash text, p_tope_total integer)
returns text language plpgsql security invoker set search_path = '' as $$
begin
  -- Un solo candado para todos: si no, el tope general se podría pasar.
  perform pg_advisory_xact_lock(hashtext('cliente_codigos'));
  delete from public.cliente_codigos where creado_en < now() - interval '1 day';
  if (select count(*) from public.cliente_codigos
      where mail = p_mail and creado_en > now() - interval '1 hour') >= 3 then
    return 'hora';
  end if;
  if (select count(*) from public.cliente_codigos where mail = p_mail) >= 10 then
    return 'dia';
  end if;
  if (select count(*) from public.cliente_codigos) >= p_tope_total then
    return 'total';
  end if;
  insert into public.cliente_codigos (mail, codigo_hash) values (p_mail, p_codigo_hash);
  return 'ok';
end;
$$;

create or replace function usar_codigo_cliente(p_mail text, p_codigo_hash text, p_token_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  v_ok boolean;
begin
  update public.cliente_codigos c
  set intentos = c.intentos + 1, usado = (c.codigo_hash = p_codigo_hash)
  where c.id = (select max(u.id) from public.cliente_codigos u where u.mail = p_mail)
    and not c.usado and c.intentos < 5 and c.creado_en > now() - interval '10 minutes'
  returning c.usado into v_ok;
  if v_ok is not true then
    return false;
  end if;
  delete from public.cliente_sesiones where vence_en < now();
  insert into public.cliente_sesiones (token_hash, mail) values (p_token_hash, p_mail);
  return true;
end;
$$;

revoke execute on function permitir (text, integer, integer) from public, anon, authenticated;
revoke execute on function pedir_codigo_cliente (text, text, integer) from public, anon, authenticated;
revoke execute on function usar_codigo_cliente (text, text, text) from public, anon, authenticated;
grant execute on function permitir (text, integer, integer) to service_role;
grant execute on function pedir_codigo_cliente (text, text, integer) to service_role;
grant execute on function usar_codigo_cliente (text, text, text) to service_role;

grant select, insert, delete on limites to service_role;
grant select, insert, update, delete on cliente_codigos to service_role;
grant select, insert, delete, update (vence_en) on cliente_sesiones to service_role;
grant update (cancelado_por_cliente) on pedidos to service_role;
