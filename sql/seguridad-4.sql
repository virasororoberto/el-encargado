-- ============================================================
--  MÓDULO SEGURIDAD — parte 4: push a los empleados
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

-- Reutilizamos la tabla push_subs (la de los locales) agregando empleado_id.
-- Las suscripciones de empleados tendrán local nulo y empleado_id cargado.
alter table push_subs add column if not exists empleado_id text;
create index if not exists ix_push_subs_emp on push_subs(empleado_id);

notify pgrst, 'reload schema';
