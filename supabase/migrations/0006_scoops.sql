-- Gramos de cada variante y de cada scoop, para calcular cuántos rinde y el precio por scoop.
-- Se pega completo en el SQL Editor, con los productos ya cargados. Repetirlo no cambia nada.

alter table variantes add column if not exists gramos integer check (gramos > 0);
alter table categorias add column if not exists gramos_scoop numeric check (gramos_scoop > 0);
alter table productos add column if not exists gramos_scoop numeric check (gramos_scoop > 0);

comment on column variantes.gramos is
  'Contenido neto en gramos (1 kg = 1000). Vacío: no se muestra el precio por scoop.';
comment on column categorias.gramos_scoop is
  'Gramos de un scoop. Vacío: los productos de la categoría no muestran el precio por scoop.';
comment on column productos.gramos_scoop is
  'Opcional: si el envase dice otra medida. Vacío: se usa la de la categoría.';

-- Completa los gramos a partir del tamaño: "1 kg" → 1000, "Doypack 300 g" → 300.
update variantes v
set gramos = round(
  replace(t.partes[1], ',', '.')::numeric
  * case when lower(t.partes[2]) = 'kg' then 1000 else 1 end
)
from (
  select id, regexp_match(tamano, '(\d+(?:[.,]\d+)?)\s*(kg|grs?|g)\M', 'i') as partes
  from variantes
) t
where t.id = v.id and t.partes is not null and v.gramos is null;

update categorias c
set gramos_scoop = d.gramos
from (values ('Proteína', 30), ('Creatina', 5), ('Pre-entreno', 10)) as d (nombre, gramos)
where c.nombre = d.nombre and c.gramos_scoop is null;

-- Para revisar: lo que quede con gramos vacíos hay que completarlo a mano.
select v.id, p.nombre, v.sabor, v.tamano, v.gramos,
       coalesce(p.gramos_scoop, c.gramos_scoop) as gramos_scoop
from variantes v
join productos p on p.id = v.producto_id
join categorias c on c.id = p.categoria_id
order by v.id;
