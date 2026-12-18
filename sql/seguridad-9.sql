-- ============================================================
--  MÓDULO SEGURIDAD — parte 9: video en la auditoría de rubros
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
--  Las fotos siguen en seg_aud.fotos (hasta 3, separadas por " | ").
-- ============================================================

alter table seg_aud add column if not exists video text;   -- URL pública del video corto del local (opcional)

notify pgrst, 'reload schema';
