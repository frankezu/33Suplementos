-- Orden de las categorías en la tienda.
-- Se pega completo en el SQL Editor, con las categorías ya cargadas: si no, el orden queda vacío
-- sin ningún aviso. Repetirlo no pisa un orden ya cargado.

alter table categorias add column if not exists orden integer;

comment on column categorias.orden is
  'Lugar en la tienda: 1 va primero. Vacío: al final, por orden alfabético.';

update categorias c
set orden = d.orden
from (values
  ('Proteína', 1), ('Creatina', 2), ('Pre-entreno', 3)
) as d (nombre, orden)
where c.nombre = d.nombre and c.orden is null;

select nombre, orden from categorias order by orden nulls last, nombre;
