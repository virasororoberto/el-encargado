-- ============================================================
--  MI LOCAL — Sección comercial con IA · MEJORAS (publicaciones a pedido)
--  Correr UNA sola vez en Supabase (SQL Editor), en una consulta nueva y vacía.
--  Solo agrega cosas nuevas: no cambia ni borra nada de lo que ya existe.
-- ============================================================

-- 1) PUBLICACIONES QUE PIDE CADA LOCAL ("Mis publicaciones generadas")
--    Cada fila es una publicación generada con IA a pedido del comerciante.
--    Borrar una publicación solo la oculta (borrado = fecha): sigue contando para el cupo
--    de esa semana, así borrar no devuelve el cupo.
create table if not exists public.publicaciones_ia_extra (
  id           bigint generated always as identity primary key,
  local        int  not null,
  producto_id  text not null,
  titulo       text not null,
  descripcion  text not null,
  cta          text not null,
  palabras     text,                   -- palabras clave, separadas por coma
  modelo       text,
  tokens       int,                    -- tokens que informó la IA (si los informa)
  creado       timestamptz not null default now(),
  borrado      timestamptz
);
create index if not exists publicaciones_ia_extra_local_creado on public.publicaciones_ia_extra (local, creado desc);
alter table public.publicaciones_ia_extra enable row level security;
-- Sin políticas: nadie la lee ni la escribe directo. Todo pasa por las funciones de abajo,
-- que piden la clave del local (así cada local ve solo lo suyo).

-- 2) TURNO DE GENERACIÓN: una sola generación a la vez por local
--    (evita que dos toques seguidos o dos celulares a la vez pasen el cupo).
create table if not exists public.publicaciones_ia_extra_turno (
  local     int primary key,
  en_curso  timestamptz
);
alter table public.publicaciones_ia_extra_turno enable row level security;

-- 3) CUPO SEMANAL GLOBAL (lo cambia la administración desde El Encargado, sin tocar código)
insert into public.portal_config (clave, valor)
select 'ia_cupo_semanal', '2'
where not exists (select 1 from public.portal_config where clave = 'ia_cupo_semanal');

-- ===== Funciones internas =====
create or replace function public._ia_clave_ok(p_local int, p_clave text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v text;
begin
  select regexp_replace(trim(coalesce(clave::text, '')), '\.0+$', '') into v from locales where local = p_local;
  return v is not null and v <> '' and v = regexp_replace(trim(coalesce(p_clave, '')), '\.0+$', '');
end $$;

-- Lunes 00:00 de esta semana, hora de Argentina.
create or replace function public._ia_semana()
returns timestamptz language sql stable as $$
  select date_trunc('week', now() at time zone 'America/Argentina/Buenos_Aires') at time zone 'America/Argentina/Buenos_Aires';
$$;

-- Cupo semanal configurado (entero no negativo; si no hay valor, 2).
create or replace function public._ia_cupo()
returns int language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nullif(left(regexp_replace(valor::text, '[^0-9]', '', 'g'), 4), '')::int
       from portal_config where clave = 'ia_cupo_semanal' limit 1),
    2);
$$;

create or replace function public._ia_usadas(p_local int)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from publicaciones_ia_extra where local = p_local and creado >= _ia_semana();
$$;

revoke all on function public._ia_clave_ok(int, text) from public, anon, authenticated;
revoke all on function public._ia_usadas(int) from public, anon, authenticated;

-- ===== Funciones que usa el servidor del portal (/api/publicaciones) =====

-- Cupo y publicaciones guardadas del local.
create or replace function public.ia_extra_estado(p_local int, p_clave text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_desde timestamptz := _ia_semana();
begin
  if not _ia_clave_ok(p_local, p_clave) then return jsonb_build_object('error', 'clave'); end if;
  return jsonb_build_object(
    'usadas', _ia_usadas(p_local),
    'limite', _ia_cupo(),
    'renueva', v_desde + interval '7 days',
    'publicaciones', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'producto_id', producto_id, 'titulo', titulo,
               'descripcion', descripcion, 'cta', cta, 'palabras', palabras, 'creado', creado) order by creado desc)
        from (select * from publicaciones_ia_extra where local = p_local and borrado is null order by creado desc limit 60) x
    ), '[]'::jsonb)
  );
end $$;

-- Pide turno ANTES de llamar a la IA: controla la clave, el cupo y que no haya otra generación en curso.
-- No descuenta nada: el cupo se descuenta recién cuando se guarda una publicación correcta.
create or replace function public.ia_extra_reservar(p_local int, p_clave text)
returns text language plpgsql security definer set search_path = public as $$
declare v_en timestamptz;
begin
  if not _ia_clave_ok(p_local, p_clave) then return 'clave'; end if;
  insert into publicaciones_ia_extra_turno(local) values (p_local) on conflict (local) do nothing;
  select en_curso into v_en from publicaciones_ia_extra_turno where local = p_local for update;
  if v_en is not null and v_en > now() - interval '90 seconds' then return 'espera'; end if;
  if _ia_usadas(p_local) >= _ia_cupo() then return 'limite'; end if;
  update publicaciones_ia_extra_turno set en_curso = now() where local = p_local;
  return 'ok';
end $$;

-- Guarda la publicación generada (recién acá se descuenta el cupo) y libera el turno.
create or replace function public.ia_extra_guardar(p_local int, p_clave text, p_producto text, p_titulo text,
  p_descripcion text, p_cta text, p_palabras text default null, p_modelo text default null, p_tokens int default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r publicaciones_ia_extra%rowtype;
begin
  if not _ia_clave_ok(p_local, p_clave) then return jsonb_build_object('error', 'clave'); end if;
  insert into publicaciones_ia_extra_turno(local) values (p_local) on conflict (local) do nothing;
  perform 1 from publicaciones_ia_extra_turno where local = p_local for update;
  if not exists (select 1 from productos where id::text = p_producto and local = p_local) then
    update publicaciones_ia_extra_turno set en_curso = null where local = p_local;
    return jsonb_build_object('error', 'producto');
  end if;
  -- Control final con el cupo vigente (por si la administración lo bajó mientras se generaba).
  if _ia_usadas(p_local) >= _ia_cupo() then
    update publicaciones_ia_extra_turno set en_curso = null where local = p_local;
    return jsonb_build_object('error', 'limite');
  end if;
  insert into publicaciones_ia_extra(local, producto_id, titulo, descripcion, cta, palabras, modelo, tokens)
  values (p_local, p_producto, left(p_titulo, 120), left(p_descripcion, 600), left(p_cta, 160),
          left(p_palabras, 300), left(p_modelo, 60), p_tokens)
  returning * into r;
  update publicaciones_ia_extra_turno set en_curso = null where local = p_local;
  return jsonb_build_object('id', r.id, 'producto_id', r.producto_id, 'titulo', r.titulo, 'descripcion', r.descripcion,
    'cta', r.cta, 'palabras', r.palabras, 'creado', r.creado);
end $$;

-- Libera el turno si la IA falló (no se descuenta nada).
create or replace function public.ia_extra_liberar(p_local int, p_clave text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not _ia_clave_ok(p_local, p_clave) then return false; end if;
  update publicaciones_ia_extra_turno set en_curso = null where local = p_local;
  return true;
end $$;

-- Borra (oculta) una publicación del propio local. No devuelve cupo.
create or replace function public.ia_extra_borrar(p_local int, p_clave text, p_id bigint)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not _ia_clave_ok(p_local, p_clave) then return false; end if;
  update publicaciones_ia_extra set borrado = now() where id = p_id and local = p_local and borrado is null;
  return found;
end $$;

-- Estadísticas de la semana para El Encargado (solo números, sin textos).
create or replace function public.ia_extra_estadisticas()
returns jsonb language sql stable security definer set search_path = public as $$
  with s as (select _ia_semana() as desde, _ia_cupo() as limite),
  u as (
    select e.local, count(*)::int as generadas, coalesce(sum(e.tokens), 0)::int as tokens
      from publicaciones_ia_extra e, s where e.creado >= s.desde group by e.local
  )
  select jsonb_build_object(
    'desde', s.desde, 'renueva', s.desde + interval '7 days', 'limite', s.limite,
    'total', coalesce((select sum(generadas) from u), 0),
    'locales', (select count(*) from u),
    'tokens', coalesce((select sum(tokens) from u), 0),
    'por_local', coalesce((
      select jsonb_agg(jsonb_build_object('local', u.local, 'nombre', l.nombre, 'generadas', u.generadas,
               'disponibles', greatest(0, s.limite - u.generadas), 'tokens', u.tokens) order by u.generadas desc, u.local)
        from u left join locales l on l.local = u.local
    ), '[]'::jsonb)
  ) from s;
$$;

grant execute on function public.ia_extra_estado(int, text) to anon;
grant execute on function public.ia_extra_reservar(int, text) to anon;
grant execute on function public.ia_extra_guardar(int, text, text, text, text, text, text, text, int) to anon;
grant execute on function public.ia_extra_liberar(int, text) to anon;
grant execute on function public.ia_extra_borrar(int, text, bigint) to anon;
grant execute on function public.ia_extra_estadisticas() to anon;

notify pgrst, 'reload schema';
