-- Cuenta de Instagram de la tienda (usuario, @usuario o link). Vacía: no se muestra el botón.
alter table config add column if not exists instagram text not null default '';
