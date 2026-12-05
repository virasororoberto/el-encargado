-- ============================================================
--  MÓDULO SEGURIDAD — parte 6: escalada de horarios + multas
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

-- Registro de cada incumplimiento de horario (1 por local por día)
create table if not exists seg_infracciones (
  id          text primary key default gen_random_uuid()::text,
  local       int,
  fecha       date,
  tipo        text,          -- apertura | cierre
  estado      text,          -- tarde | cerrado | temprano | abierto
  motivo      text,          -- comentario del seguridad (si el local avisó por qué)
  contador    int,           -- posición en la escalada (1,2,3 amable; 4 duro; 5+ multa)
  nivel       text,          -- amable | duro | multa
  multa_monto numeric default 0,
  mensaje     text,          -- texto exacto que se le envió al local
  visto_local boolean default false,
  hora        timestamptz default now()
);
create index if not exists ix_seg_infra_local on seg_infracciones(local);
create index if not exists ix_seg_infra_fecha on seg_infracciones(fecha);

-- Config editable (monto de la multa, etc.)
create table if not exists seg_config ( clave text primary key, valor text );
insert into seg_config(clave,valor) values ('multa_monto','10000') on conflict (clave) do nothing;

alter table seg_infracciones disable row level security;
alter table seg_config       disable row level security;
grant all on seg_infracciones, seg_config to anon, authenticated, service_role;
notify pgrst, 'reload schema';
