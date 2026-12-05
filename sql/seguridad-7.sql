-- ============================================================
--  MÓDULO SEGURIDAD — parte 7: auditoría de rubros rotativa
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

-- Planilla de auditoría de rubros (1 fila por local auditado por día)
create table if not exists seg_aud (
  id             text primary key default gen_random_uuid()::text,
  fecha          date,
  tarea_id       text,
  local          int,
  rubro_definido text,     -- el rubro que tenemos cargado nosotros
  rubro_visto    text,     -- lo que el seguridad observa
  fotos          text,     -- URLs separadas por " | "
  estado         text default 'pendiente',  -- pendiente | hecho
  empleado_id    text,
  hora           timestamptz default now()
);
create index if not exists ix_seg_aud_fecha on seg_aud(fecha);
create index if not exists ix_seg_aud_local on seg_aud(local);

-- Cuántos locales al azar por día (para la tarea de auditoría)
alter table seg_tareas add column if not exists aud_cant int;

alter table seg_aud disable row level security;
grant all on seg_aud to anon, authenticated, service_role;
notify pgrst, 'reload schema';
