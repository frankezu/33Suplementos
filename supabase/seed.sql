-- Datos de prueba: precios, stock y configuración inventados.
-- Se pega en el SQL Editor después de 0001_esquema.sql, una sola vez.

insert into marcas (nombre) values
  ('Body Advance'),
  ('ENA Sport'),
  ('Gentech'),
  ('Gold Nutrition'),
  ('Star Nutrition'),
  ('Xtrenght');

insert into categorias (nombre) values
  ('Proteína'),
  ('Creatina'),
  ('Pre-entreno'),
  ('Aminoácidos'),
  ('Vitaminas');

insert into productos (marca_id, submarca, nombre, categoria_id, descripcion, activo)
select m.id, d.submarca, d.nombre, c.id, d.descripcion, d.activo
from (values
  (1,  'Star Nutrition', 'Platinum', 'Whey Protein',         'Proteína', 'Proteína de suero concentrada. Texto de prueba.',      true),
  (2,  'Star Nutrition', 'Premium',  'Whey Protein',         'Proteína', 'Proteína de suero. Texto de prueba.',                  true),
  (3,  'ENA Sport',      'True Made', 'Whey Protein',        'Proteína', 'Proteína de suero. Texto de prueba.',                  true),
  (4,  'ENA Sport',      null,       'Complete Protein',     'Proteína', 'Proteína. Texto de prueba.',                           true),
  (5,  'Xtrenght',       null,       'Whey Protein',         'Proteína', 'Proteína de suero. Texto de prueba.',                  false),
  (6,  'Body Advance',   null,       'Whey Protein',         'Proteína', 'Proteína de suero. Texto de prueba.',                  false),
  (7,  'Star Nutrition', null,       'Creatina Monohidrato', 'Creatina', 'Creatina monohidrato. Texto de prueba.',               true),
  (8,  'ENA Sport',      null,       'Creatina Micronizada', 'Creatina', 'Creatina monohidrato micronizada. Texto de prueba.',   true),
  (9,  'Gold Nutrition', null,       'Creatina Monohidrato', 'Creatina', 'Creatina monohidrato. Texto de prueba.',               true),
  (10, 'Gentech',        null,       'Creatina Monohidrato', 'Creatina', 'Creatina monohidrato. Texto de prueba.',               false),
  (11, 'Star Nutrition', null,       'Pump V8',              'Pre-entreno', 'Pre-entreno en polvo. Texto de prueba.',             true)
) as d (orden, marca, submarca, nombre, categoria, descripcion, activo)
join marcas m on m.nombre = d.marca
join categorias c on c.nombre = d.categoria
order by d.orden;

insert into variantes (producto_id, sabor, tamano, precio, precio_oferta, stock)
select p.id, d.sabor, d.tamano, d.precio, d.precio_oferta, d.stock
from (values
  (1,  'Star Nutrition', 'Platinum', 'Whey Protein',         'Chocolate', '1 kg',  50000,  45000, 6),
  (2,  'Star Nutrition', 'Platinum', 'Whey Protein',         'Vainilla',  '1 kg',  50000,  null,  3),
  (3,  'Star Nutrition', 'Platinum', 'Whey Protein',         'Chocolate', '3 kg',  130000, null,  2),
  (4,  'Star Nutrition', 'Premium',  'Whey Protein',         'Chocolate', '1 kg',  42000,  null,  4),
  (5,  'ENA Sport',      'True Made', 'Whey Protein',        'Chocolate', '930 g', 45000,  null,  5),
  (6,  'ENA Sport',      'True Made', 'Whey Protein',        'Vainilla',  '930 g', 45000,  null,  0),
  (7,  'ENA Sport',      null,       'Complete Protein',     'Chocolate', '1 kg',  42000,  null,  4),
  (8,  'Xtrenght',       null,       'Whey Protein',         'Chocolate', '1 kg',  48000,  null,  4),
  (9,  'Body Advance',   null,       'Whey Protein',         'Vainilla',  '1 kg',  40000,  null,  3),
  (10, 'Star Nutrition', null,       'Creatina Monohidrato', null,        'Doypack 300 g', 25000,  null,  10),
  (11, 'Star Nutrition', null,       'Creatina Monohidrato', null,        '1 kg',  70000,  null,  2),
  (12, 'ENA Sport',      null,       'Creatina Micronizada', null,        'Doypack 300 g', 24000,  22000, 8),
  (13, 'Gold Nutrition', null,       'Creatina Monohidrato', null,        'Doypack 300 g', 20000,  null,  7),
  (14, 'Gentech',        null,       'Creatina Monohidrato', null,        '300 g', 21000,  null,  5),
  (15, 'Star Nutrition', null,       'Pump V8',              'Açaí',         '285 g', 35000, null, 4),
  (16, 'Star Nutrition', null,       'Pump V8',              'Citrus Slush', '285 g', 35000, null, 4),
  (17, 'Star Nutrition', null,       'Pump V8',              'Grape Attack', '285 g', 35000, null, 4),
  (18, 'Star Nutrition', null,       'Pump V8',              'Watermelon',   '285 g', 35000, null, 4)
) as d (orden, marca, submarca, nombre, sabor, tamano, precio, precio_oferta, stock)
join marcas m on m.nombre = d.marca
join productos p
  on p.marca_id = m.id
 and p.nombre = d.nombre
 and p.submarca is not distinct from d.submarca
order by d.orden;

insert into config
  (id, descuento_transferencia, alias, cvu, titular, direccion_retiro, horario_retiro, whatsapp_tienda)
values
  (1, 10, 'alias.de.prueba', '0000000000000000000000', 'Titular de prueba',
   'Dirección de prueba 123', 'Lunes a viernes de 8 a 22 h', '');
