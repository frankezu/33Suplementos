-- Nombre del lugar de retiro. La tienda ya no usa horario_retiro: el horario se coordina con el vendedor.
alter table config add column if not exists lugar_retiro text not null default '';
