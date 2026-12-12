-- ============================================================
--  MI LOCAL — Sección comercial con IA
--  Correr UNA sola vez en Supabase (SQL Editor). No toca nada existente.
-- ============================================================

-- 1) PUBLICACIONES GUARDADAS
--    Una por producto. Se arman la primera vez y se reusan sin volver a llamar a la IA,
--    hasta que cambia el producto (título, precio, descripción, talles o foto) o el local
--    pide "Generar nuevas publicaciones". El precio y la ubicación no se guardan acá:
--    salen siempre del producto real.
create table if not exists public.publicaciones_ia (
  local        int  not null,
  producto_id  text not null,
  firma        text not null,          -- huella del producto cuando se escribió el texto
  titulo       text not null,
  descripcion  text not null,
  cta          text not null,
  modelo       text,
  creado       timestamptz not null default now(),
  primary key (local, producto_id)
);
alter table public.publicaciones_ia enable row level security;
drop policy if exists publicaciones_ia_leer on public.publicaciones_ia;
create policy publicaciones_ia_leer on public.publicaciones_ia for select using (true);
-- Sin permiso para escribir directo: solo por ia_guardar (más abajo), con la clave del local.

-- 2) CONTROL DE USO
--    Cuántas veces generó cada local en el día. Nadie la lee ni la escribe directo.
create table if not exists public.publicaciones_ia_uso (
  local   int  primary key,
  dia     date not null default current_date,
  veces   int  not null default 0,
  ultimo  timestamptz
);
alter table public.publicaciones_ia_uso enable row level security;

-- Topes: 5 generaciones por local por día, 300 en total por día en toda la Feria,
-- y una sola a la vez por local (si toca dos veces seguidas, la segunda espera).
create or replace function public.ia_reservar(p_local int, p_clave text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_clave text;
  v_hoy   date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_total int;
  u       publicaciones_ia_uso%rowtype;
begin
  select regexp_replace(trim(coalesce(clave::text, '')), '\.0+$', '') into v_clave
    from locales where local = p_local;
  if v_clave is null or v_clave = '' or v_clave <> trim(coalesce(p_clave, '')) then
    return 'clave';
  end if;

  insert into publicaciones_ia_uso(local, dia, veces) values (p_local, v_hoy, 0)
    on conflict (local) do nothing;
  select * into u from publicaciones_ia_uso where local = p_local for update;
  if u.dia <> v_hoy then u.dia := v_hoy; u.veces := 0; end if;

  if u.ultimo is not null and u.ultimo > now() - interval '40 seconds' then return 'espera'; end if;
  if u.veces >= 5 then return 'limite'; end if;
  select coalesce(sum(veces), 0) into v_total from publicaciones_ia_uso where dia = v_hoy and local <> p_local;
  if v_total + u.veces >= 300 then return 'limite_feria'; end if;

  update publicaciones_ia_uso set dia = u.dia, veces = u.veces + 1, ultimo = now() where local = p_local;
  return 'ok';
end $$;

-- Guarda los textos nuevos. Solo para productos de ese mismo local y con su clave.
create or replace function public.ia_guardar(p_local int, p_clave text, p_items jsonb, p_modelo text default null)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_clave text;
  x       jsonb;
  n       int := 0;
begin
  select regexp_replace(trim(coalesce(clave::text, '')), '\.0+$', '') into v_clave
    from locales where local = p_local;
  if v_clave is null or v_clave = '' or v_clave <> trim(coalesce(p_clave, '')) then
    raise exception 'clave';
  end if;
  for x in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    if exists (select 1 from productos where id::text = x->>'producto_id' and local = p_local) then
      insert into publicaciones_ia(local, producto_id, firma, titulo, descripcion, cta, modelo, creado)
      values (p_local, x->>'producto_id', left(x->>'firma', 64), left(x->>'titulo', 120),
              left(x->>'descripcion', 600), left(x->>'cta', 160), left(p_modelo, 60), now())
      on conflict (local, producto_id) do update
        set firma = excluded.firma, titulo = excluded.titulo, descripcion = excluded.descripcion,
            cta = excluded.cta, modelo = excluded.modelo, creado = now();
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

grant execute on function public.ia_reservar(int, text) to anon;
grant execute on function public.ia_guardar(int, text, jsonb, text) to anon;

notify pgrst, 'reload schema';
