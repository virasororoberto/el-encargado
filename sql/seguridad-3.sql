-- ============================================================
--  MÓDULO SEGURIDAD — parte 3: Fichaje (ingreso/salida) + Cocina
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

-- Ingreso / salida de cada empleado por día
create table if not exists seg_fichajes (
  id          text primary key default gen_random_uuid()::text,
  fecha       date default (now() at time zone 'America/Argentina/Cordoba')::date,
  empleado_id text,
  ingreso     timestamptz,
  salida      timestamptz
);
create index if not exists ix_seg_fich_fecha on seg_fichajes(fecha);

-- Las novedades ahora distinguen tipo: 'novedad' (lo de siempre) o 'cocina'
alter table seg_novedades add column if not exists tipo text default 'novedad';

alter table seg_fichajes disable row level security;
grant all on seg_fichajes to anon, authenticated, service_role;
notify pgrst, 'reload schema';
