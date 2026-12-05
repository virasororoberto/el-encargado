-- ============================================================
--  MÓDULO SEGURIDAD — parte 8: aviso de rubro al local (con retraso)
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

alter table seg_aud add column if not exists coincide     boolean;      -- el seguridad marca si coincide o no
alter table seg_aud add column if not exists notif_estado  text;         -- null | pendiente | enviado
alter table seg_aud add column if not exists notif_cuando  timestamptz;  -- cuándo mandar el aviso (now + ~18 min)

create index if not exists ix_seg_aud_notif on seg_aud(notif_estado);

notify pgrst, 'reload schema';
