-- ============================================================
--  MÓDULO SEGURIDAD — parte 2: Novedades + Faltantes/Compras
--  Correr UNA sola vez en Supabase (SQL Editor).
--  No toca nada existente.
-- ============================================================

-- Novedades que carga seguridad en su turno
create table if not exists seg_novedades (
  id          text primary key default gen_random_uuid()::text,
  fecha       date default (now() at time zone 'America/Argentina/Cordoba')::date,
  empleado_id text,
  rol         text default 'seguridad',
  texto       text,
  foto        text,
  estado      text default 'abierta',   -- abierta | vista
  hora        timestamptz default now()
);

-- Faltantes que carga limpieza (lista de compras para la administración)
create table if not exists seg_insumos (
  id          text primary key default gen_random_uuid()::text,
  fecha       date default (now() at time zone 'America/Argentina/Cordoba')::date,
  empleado_id text,
  producto    text,
  nota        text,
  estado      text default 'pendiente', -- pendiente | comprado
  hora        timestamptz default now()
);

create index if not exists ix_seg_nov_fecha on seg_novedades(fecha);
create index if not exists ix_seg_ins_estado on seg_insumos(estado);

-- Permisos + desactivar RLS + refrescar el cache del API (importante)
alter table seg_novedades disable row level security;
alter table seg_insumos   disable row level security;
grant all on seg_novedades, seg_insumos to anon, authenticated, service_role;
notify pgrst, 'reload schema';
