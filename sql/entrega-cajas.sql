-- Entrega de cajas del sorteo (pantalla de seguridad)
-- Todo es nuevo: no modifica tablas ni datos existentes.
-- Las tablas viven en "privado" (sin acceso con la clave pública); la pantalla entra solo por estas funciones,
-- que validan en el servidor el empleado y su clave.

create table if not exists privado.premios_sorteo(
  id text primary key,
  titulo text not null,
  retiro text,
  total int,
  visible_hasta timestamptz not null,
  es_prueba boolean not null default false
);
create table if not exists privado.premios(
  id uuid primary key default gen_random_uuid(),
  sorteo text not null references privado.premios_sorteo(id),
  tanda int not null,
  orden int not null,
  usuario text not null,
  entregado_en timestamptz,
  entregado_por text,
  retira text,
  acepta boolean,
  foto text,
  foto_en timestamptz,
  creado timestamptz not null default now(),
  unique(sorteo,tanda,orden)
);
create unique index if not exists premios_usuario_uq on privado.premios(sorteo, lower(usuario));
create table if not exists privado.premios_log(
  id bigint generated always as identity primary key,
  premio uuid not null, accion text not null, empleado text, cuando timestamptz not null default now(), datos jsonb
);
create table if not exists privado.premios_subida(
  path text primary key, premio uuid not null, empleado text not null, creado timestamptz not null default now()
);
alter table privado.premios_sorteo enable row level security;
alter table privado.premios enable row level security;
alter table privado.premios_log enable row level security;
alter table privado.premios_subida enable row level security;
revoke all on privado.premios_sorteo, privado.premios, privado.premios_log, privado.premios_subida from public, anon, authenticated;

-- ¿Es un empleado activo que entrega cajas? (limpieza no)
create or replace function privado._premio_emp(p_emp text, p_clave text) returns text
language sql stable security definer set search_path='' as $$
  select e.id from public.seg_empleados e
  where e.id=p_emp and coalesce(trim(e.clave),'')<>'' and trim(e.clave)=trim(coalesce(p_clave,''))
    and e.activo is not false and coalesce(e.rol,'seguridad')<>'limpieza'
$$;
revoke all on function privado._premio_emp(text,text) from public, anon, authenticated;

create or replace function privado._premio_json(p privado.premios) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',p.id,'tanda',p.tanda,'orden',p.orden,'usuario',p.usuario,
    'entregado_en',p.entregado_en,'entregado_por',(select coalesce(e.nombre,e.usuario) from public.seg_empleados e where e.id=p.entregado_por),
    'retira',p.retira,'acepta',p.acepta,'foto',p.foto)
$$;
revoke all on function privado._premio_json(privado.premios) from public, anon, authenticated;

create or replace function public.premios_lista(p_emp text, p_clave text, p_prueba boolean default false) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if privado._premio_emp(p_emp,p_clave) is null then return jsonb_build_object('ok',false,'error','clave'); end if;
  return jsonb_build_object('ok',true,'sorteos',coalesce((
    select jsonb_agg(jsonb_build_object('id',s.id,'titulo',s.titulo,'retiro',s.retiro,'total',s.total,'es_prueba',s.es_prueba,
      'premios',(select jsonb_agg(privado._premio_json(p) order by p.tanda,p.orden) from privado.premios p where p.sorteo=s.id))
      order by s.es_prueba desc, s.id)
    from privado.premios_sorteo s
    where now()<s.visible_hasta and (not s.es_prueba or p_prueba)
      and exists(select 1 from privado.premios p where p.sorteo=s.id)),'[]'::jsonb));
end $$;

-- Marca la entrega. Si otro ya la marcó, no la pisa: devuelve quién y a qué hora.
create or replace function public.premio_entregar(p_emp text, p_clave text, p_id uuid, p_retira text, p_acepta boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_emp text; r privado.premios;
begin
  v_emp:=privado._premio_emp(p_emp,p_clave);
  if v_emp is null then return jsonb_build_object('ok',false,'error','clave'); end if;
  select * into r from privado.premios where id=p_id for update;
  if not found then return jsonb_build_object('ok',false,'error','no_existe'); end if;
  if r.entregado_en is not null then return jsonb_build_object('ok',false,'error','ya','premio',privado._premio_json(r)); end if;
  update privado.premios set entregado_en=now(), entregado_por=v_emp, retira=nullif(left(trim(coalesce(p_retira,'')),80),''), acepta=p_acepta
    where id=p_id returning * into r;
  insert into privado.premios_log(premio,accion,empleado) values(p_id,'entregar',v_emp);
  return jsonb_build_object('ok',true,'premio',privado._premio_json(r));
end $$;

-- Corrige nombre o permiso de una entrega ya marcada.
create or replace function public.premio_datos(p_emp text, p_clave text, p_id uuid, p_retira text, p_acepta boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_emp text; r privado.premios;
begin
  v_emp:=privado._premio_emp(p_emp,p_clave);
  if v_emp is null then return jsonb_build_object('ok',false,'error','clave'); end if;
  update privado.premios set retira=nullif(left(trim(coalesce(p_retira,'')),80),''), acepta=p_acepta
    where id=p_id and entregado_en is not null returning * into r;
  if not found then return jsonb_build_object('ok',false,'error','no_existe'); end if;
  insert into privado.premios_log(premio,accion,empleado,datos) values(p_id,'datos',v_emp,jsonb_build_object('acepta',p_acepta));
  return jsonb_build_object('ok',true,'premio',privado._premio_json(r));
end $$;

-- Deshace un toque por error. Lo anterior queda en el historial.
create or replace function public.premio_deshacer(p_emp text, p_clave text, p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_emp text; r privado.premios; a jsonb;
begin
  v_emp:=privado._premio_emp(p_emp,p_clave);
  if v_emp is null then return jsonb_build_object('ok',false,'error','clave'); end if;
  select * into r from privado.premios where id=p_id for update;
  if not found then return jsonb_build_object('ok',false,'error','no_existe'); end if;
  a:=privado._premio_json(r);
  update privado.premios set entregado_en=null, entregado_por=null, retira=null, acepta=null, foto=null, foto_en=null
    where id=p_id returning * into r;
  insert into privado.premios_log(premio,accion,empleado,datos) values(p_id,'deshacer',v_emp,a);
  return jsonb_build_object('ok',true,'premio',privado._premio_json(r));
end $$;

-- Da permiso para subir UNA foto con un nombre al azar.
create or replace function public.premio_foto_pedir(p_emp text, p_clave text, p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_emp text; v_path text;
begin
  v_emp:=privado._premio_emp(p_emp,p_clave);
  if v_emp is null then return jsonb_build_object('ok',false,'error','clave'); end if;
  if not exists(select 1 from privado.premios where id=p_id and entregado_en is not null) then
    return jsonb_build_object('ok',false,'error','no_existe'); end if;
  if (select count(*) from privado.premios_subida where premio=p_id)>=30 then
    return jsonb_build_object('ok',false,'error','muchas'); end if;
  v_path:=gen_random_uuid()::text||'.jpg';
  insert into privado.premios_subida(path,premio,empleado) values(v_path,p_id,v_emp);
  return jsonb_build_object('ok',true,'path',v_path);
end $$;

-- Confirma que la foto llegó y la une a la entrega.
create or replace function public.premio_foto_lista(p_emp text, p_clave text, p_id uuid, p_path text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_emp text; r privado.premios;
begin
  v_emp:=privado._premio_emp(p_emp,p_clave);
  if v_emp is null then return jsonb_build_object('ok',false,'error','clave'); end if;
  if not exists(select 1 from privado.premios_subida where path=p_path and premio=p_id)
     or not exists(select 1 from storage.objects where bucket_id='premios' and name=p_path) then
    return jsonb_build_object('ok',false,'error','foto'); end if;
  update privado.premios set foto=p_path, foto_en=now() where id=p_id and entregado_en is not null returning * into r;
  if not found then return jsonb_build_object('ok',false,'error','no_existe'); end if;
  insert into privado.premios_log(premio,accion,empleado,datos) values(p_id,'foto',v_emp,jsonb_build_object('path',p_path));
  return jsonb_build_object('ok',true,'premio',privado._premio_json(r));
end $$;

-- Usada por la regla del depósito de fotos: solo deja subir nombres con permiso de la última hora.
create or replace function public.premio_foto_permitida(p_path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from privado.premios_subida where path=p_path and creado>now()-interval '1 hour')
$$;

-- Cargar una tanda (solo desde la base, no desde la web). Repetirla no duplica ni borra nada.
--   select privado.premios_cargar_tanda('canastas-2026', 2, array['usuario1','usuario2']);
create or replace function privado.premios_cargar_tanda(p_sorteo text, p_tanda int, p_usuarios text[]) returns int
language plpgsql security definer set search_path='' as $$
declare n int;
begin
  insert into privado.premios(sorteo,tanda,orden,usuario)
  select p_sorteo,p_tanda,o,trim(leading '@' from trim(u)) from unnest(p_usuarios) with ordinality t(u,o)
  where trim(u)<>''
  on conflict do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function privado.premios_cargar_tanda(text,int,text[]) from public, anon, authenticated;

-- Depósito de fotos: se ven solo con la dirección exacta (nombre al azar), no se pueden listar, cambiar ni borrar con la clave pública.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('premios','premios',true,6291456,array['image/jpeg']) on conflict (id) do nothing;
create policy premios_subir on storage.objects for insert to anon, authenticated
  with check (bucket_id='premios' and public.premio_foto_permitida(name));
