-- Correo que se muestra en el pie de la tienda. Vacío: no se muestra.
alter table config add column if not exists correo_contacto text not null default '';
