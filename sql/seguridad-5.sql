-- ============================================================
--  MÓDULO SEGURIDAD — parte 5: HANDY (mensajes voz/texto personal <-> admin)
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

create table if not exists seg_chat (
  id          text primary key default gen_random_uuid()::text,
  de          text,            -- 'empleado' | 'admin'
  empleado_id text,            -- el empleado de la conversación (quién envía o a quién)
  texto       text,
  audio       text,            -- URL del audio (Storage)
  hora        timestamptz default now(),
  leido       boolean default false
);
create index if not exists ix_seg_chat_emp on seg_chat(empleado_id);
create index if not exists ix_seg_chat_hora on seg_chat(hora);

alter table seg_chat disable row level security;
grant all on seg_chat to anon, authenticated, service_role;
notify pgrst, 'reload schema';
