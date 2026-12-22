-- Link exacto de Google Maps (Compartir > Copiar vínculo). Vacío: se busca la dirección de retiro.
alter table config add column if not exists link_mapa text not null default '';
