-- Acuerdos con los locales: lo charlado con cada propietario, con fecha acordada y recordatorio.
-- Todo es nuevo: no modifica tablas ni datos existentes. Se puede correr más de una vez.
-- Las tablas viven en "privado" (sin acceso con la clave pública). La pantalla entra solo por las funciones ac_*,
-- que exigen un equipo habilitado: cada celular o compu pide permiso, muestra un número y el administrador lo autoriza.
-- Mi Local y el portal no leen nada de esto. Al propietario le llega un texto aparte (fecha y lo acordado), nunca la observación interna.

create table if not exists privado.acuerdos_usuarios(
  usuario text primary key,
  nombre text not null,
  admin boolean not null default false,
  activo boolean not null default true
);
insert into privado.acuerdos_usuarios(usuario,nombre,admin) values
  ('roberto','Roberto',true),('sebastian','Sebastián',false),('fernando','Fernando',false),('victoria','Victoria',false)
on conflict (usuario) do nothing;

create table if not exists privado.acuerdos_equipos(
  id uuid primary key default gen_random_uuid(),
  usuario text not null references privado.acuerdos_usuarios(usuario),
  token_hash text not null unique,
  codigo text not null,
  equipo text,
  estado text not null default 'pendiente' check (estado in ('pendiente','habilitado','quitado')),
  push jsonb,
  creado timestamptz not null default now(),
  autorizado_por text,
  autorizado_en timestamptz
);

create table if not exists privado.acuerdos(
  id uuid primary key default gen_random_uuid(),
  local integer not null,
  titular text,                         -- nombre del local al momento de la charla (si cambia el inquilino, se nota)
  tipo text not null default 'nota' check (tipo in ('pago','otro','nota')),
  hablado text not null check (length(trim(hablado)) between 1 and 2000),
  charla date not null,
  fecha date,                           -- fecha acordada (null = solo observación)
  monto numeric check (monto is null or monto > 0),
  avisar boolean not null default false,  -- mandarle el recordatorio al propietario
  asunto text check (asunto is null or length(asunto) between 1 and 140), -- lo acordado, en palabras para el propietario
  estado text not null default 'pendiente' check (estado in ('pendiente','cumplido','cancelado')),
  creado timestamptz not null default now(),
  creado_por text not null,
  cerrado_en timestamptz,
  cerrado_por text,
  check (tipo = 'nota' or fecha is not null)
);
create index if not exists acuerdos_local_ix on privado.acuerdos(local);
create index if not exists acuerdos_pend_ix on privado.acuerdos(fecha) where estado='pendiente';

create table if not exists privado.acuerdos_hist(
  id bigint generated always as identity primary key,
  acuerdo uuid not null references privado.acuerdos(id),
  cuando timestamptz not null default now(),
  quien text not null,
  accion text not null check (accion in ('creado','reprogramado','cumplido','cancelado','reabierto','nota','mensaje','aviso','aviso_prop')),
  fecha_antes date,
  fecha_nueva date,
  texto text
);
create index if not exists acuerdos_hist_ix on privado.acuerdos_hist(acuerdo, id);

-- Un recordatorio por acuerdo, por fecha y por destino: si se reprograma, vuelve a avisar por la fecha nueva.
create table if not exists privado.acuerdos_avisos(
  acuerdo uuid not null references privado.acuerdos(id),
  fecha date not null,
  destino text not null check (destino in ('equipo','dia_antes','mismo_dia')),
  cuando timestamptz not null default now(),
  equipos integer,                      -- a cuántos celulares llegó (null = se está mandando)
  primary key (acuerdo, fecha, destino)
);

create table if not exists privado.acuerdos_config(
  id boolean primary key default true check (id),
  -- La administración lo ve y recibe su aviso desde "dias_antes"; al propietario le llega un día antes y el mismo día.
  dias_antes integer not null default 2 check (dias_antes between 0 and 15),
  mensaje_propietario boolean not null default false  -- apagado: a los locales no les sale nada
);
insert into privado.acuerdos_config(id) values (true) on conflict do nothing;

alter table privado.acuerdos_usuarios enable row level security;
alter table privado.acuerdos_equipos  enable row level security;
alter table privado.acuerdos          enable row level security;
alter table privado.acuerdos_hist     enable row level security;
alter table privado.acuerdos_avisos   enable row level security;
alter table privado.acuerdos_config   enable row level security;
revoke all on privado.acuerdos_usuarios, privado.acuerdos_equipos, privado.acuerdos, privado.acuerdos_hist,
  privado.acuerdos_avisos, privado.acuerdos_config from public, anon, authenticated;

-- ===== Internas =====
create or replace function privado._ac_hoy() returns date
language sql stable set search_path='' as $$ select (now() at time zone 'America/Argentina/Cordoba')::date $$;

create or replace function privado._ac_hash(p text) returns text
language sql immutable set search_path='' as $$ select encode(sha256(convert_to(coalesce(p,''),'UTF8')),'hex') $$;

create or replace function privado._ac_usuario(p_token text) returns privado.acuerdos_usuarios
language sql stable security definer set search_path='' as $$
  select u.* from privado.acuerdos_equipos e join privado.acuerdos_usuarios u on u.usuario=e.usuario
  where length(coalesce(p_token,''))=64 and e.token_hash=privado._ac_hash(p_token) and e.estado='habilitado' and u.activo
$$;

-- Plata cargada para ese local desde el día de la charla (alquiler, mora y llave).
-- Si hay varios pagos acordados con el mismo local, la plata cubre primero el de fecha más cercana.
create or replace function privado._ac_pagado(a privado.acuerdos) returns jsonb
language sql stable security definer set search_path='' as $$
  with mov as (
    select p.fecha, p.monto from public.pagos p where p.local=a.local
    union all
    select m.fecha, m.monto from public.pagos_mora m where m.local=a.local
    union all
    select x.fecha, nullif(substring(x.detalle from '\$([0-9]+(?:\.[0-9]+)?)'),'')::numeric
      from public.auditoria x where x.accion='COBRO_LLAVE' and x.detalle like 'L'||a.local||': $%'
  ), t as (
    select coalesce(sum(monto),0) total, max(fecha) filter (where monto>0) ultimo
    from mov where (fecha at time zone 'America/Argentina/Cordoba')::date >= a.charla
  ), otros as (
    select coalesce(sum(o.monto),0) m from privado.acuerdos o
    where o.local=a.local and o.tipo='pago' and o.id<>a.id and (o.fecha,o.creado,o.id) < (a.fecha,a.creado,a.id)
      and (o.estado='pendiente' or (o.estado='cumplido' and (o.cerrado_en at time zone 'America/Argentina/Cordoba')::date >= a.charla))
  )
  select jsonb_build_object('pagado',greatest(0,t.total-otros.m),'ultimo',(t.ultimo at time zone 'America/Argentina/Cordoba')::date)
  from t, otros
$$;

create or replace function privado._ac_fecha_larga(d date) returns text
language sql immutable set search_path='' as $$
  select (array['domingo','lunes','martes','miércoles','jueves','viernes','sábado'])[extract(dow from d)::int+1]||' '||extract(day from d)::int||' de '||
    (array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'])[extract(month from d)::int]
$$;

create or replace function privado._ac_cuando(d date) returns text
language sql stable set search_path='' as $$
  select case d-privado._ac_hoy() when 0 then 'hoy, ' when 1 then 'mañana, ' else 'el ' end||privado._ac_fecha_larga(d)
$$;

-- El texto que recibe el propietario. Usa solo la fecha, el monto y el "asunto"; nunca lo anotado de la charla.
create or replace function privado._ac_mensaje(a privado.acuerdos) returns text
language sql stable security definer set search_path='' as $$
  select 'Hola, te escribimos de la administración de la Feria del Litoral. Te recordamos lo que acordamos para '||privado._ac_cuando(a.fecha)||': '||
    coalesce(a.asunto, case when a.monto is null then 'el pago pendiente'
      when g.p>0 and g.p<a.monto then 'el pago de $'||replace(to_char(a.monto-g.p,'FM999,999,999,999'),',','.')||' que falta'
      else 'el pago de $'||replace(to_char(a.monto,'FM999,999,999,999'),',','.') end)||
    '. Cualquier cosa, avisanos. ¡Gracias!'
  from (select case when a.tipo='pago' and a.asunto is null then (privado._ac_pagado(a)->>'pagado')::numeric else 0 end p) g
$$;

-- ¿Corresponde avisarle al propietario? No, si ya pagó o si en ese local ahora hay otro inquilino.
create or replace function privado._ac_avisable(a privado.acuerdos) returns boolean
language sql stable security definer set search_path='' as $$
  select a.estado='pendiente' and a.avisar and a.fecha is not null
    and exists(select 1 from public.locales l where l.local=a.local and lower(trim(coalesce(l.nombre,'')))=lower(trim(coalesce(a.titular,''))))
    and not (a.tipo='pago' and a.monto is not null and (privado._ac_pagado(a)->>'pagado')::numeric>=a.monto)
$$;

create or replace function privado._ac_json(a privado.acuerdos) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',a.id,'local',a.local,'titular',a.titular,'tipo',a.tipo,'hablado',a.hablado,
    'charla',a.charla,'fecha',a.fecha,'monto',a.monto,'estado',a.estado,'creado',a.creado,'creado_por',a.creado_por,
    'cerrado_en',a.cerrado_en,'cerrado_por',a.cerrado_por,
    'dias',case when a.fecha is null then null else a.fecha-privado._ac_hoy() end,
    'pago',case when a.tipo='pago' and a.estado='pendiente' then privado._ac_pagado(a) end,
    'avisar',a.avisar,'asunto',a.asunto,'avisable',privado._ac_avisable(a),
    'mensaje',case when a.estado='pendiente' and a.fecha is not null and (a.tipo='pago' or a.asunto is not null) then privado._ac_mensaje(a) end,
    'avisos',(select jsonb_agg(jsonb_build_object('destino',v.destino,'cuando',v.cuando,'equipos',v.equipos) order by v.cuando) from privado.acuerdos_avisos v where v.acuerdo=a.id and v.fecha=a.fecha and v.destino<>'equipo'),
    'con_avisos',exists(select 1 from public.push_subs s where s.local=a.local and s.activo),
    'hist',coalesce((select jsonb_agg(jsonb_build_object('cuando',h.cuando,'quien',h.quien,'accion',h.accion,
        'antes',h.fecha_antes,'nueva',h.fecha_nueva,'texto',h.texto) order by h.id)
      from privado.acuerdos_hist h where h.acuerdo=a.id),'[]'::jsonb))
$$;

-- ===== Equipos =====
create or replace function public.ac_pedir(p_usuario text, p_equipo text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_token text; v_cod text;
begin
  if not exists(select 1 from privado.acuerdos_usuarios where usuario=lower(trim(p_usuario)) and activo) then
    return jsonb_build_object('ok',false,'error','usuario'); end if;
  delete from privado.acuerdos_equipos where estado='pendiente' and creado < now()-interval '1 day';
  if (select count(*) from privado.acuerdos_equipos where estado='pendiente' and usuario=lower(trim(p_usuario)))>=5 then
    return jsonb_build_object('ok',false,'error','muchos'); end if;
  loop
    v_cod:=lpad((('x'||encode(extensions.gen_random_bytes(3),'hex'))::bit(24)::int % 10000)::text,4,'0');
    exit when not exists(select 1 from privado.acuerdos_equipos where estado='pendiente' and codigo=v_cod);
  end loop;
  v_token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into privado.acuerdos_equipos(usuario,token_hash,codigo,equipo)
    values(lower(trim(p_usuario)),privado._ac_hash(v_token),v_cod,left(coalesce(p_equipo,''),60));
  return jsonb_build_object('ok',true,'token',v_token,'codigo',v_cod);
end $$;

create or replace function public.ac_autorizar(p_token text, p_equipo uuid, p_si boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u privado.acuerdos_usuarios;
begin
  u:=privado._ac_usuario(p_token);
  if u.usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  if not u.admin then return jsonb_build_object('ok',false,'error','permiso'); end if;
  update privado.acuerdos_equipos set estado=case when p_si then 'habilitado' else 'quitado' end,
    push=case when p_si then push end, autorizado_por=u.nombre, autorizado_en=now()
    where id=p_equipo and (not p_si or estado='pendiente');
  return jsonb_build_object('ok',found);
end $$;

-- Para el primer equipo del administrador (se corre a mano en la base, no desde la página).
create or replace function privado.ac_habilitar(p_codigo text) returns text
language plpgsql security definer set search_path='' as $$
declare v text;
begin
  update privado.acuerdos_equipos set estado='habilitado', autorizado_por='base', autorizado_en=now()
    where estado='pendiente' and codigo=p_codigo returning usuario into v;
  return coalesce('habilitado: '||v,'no hay ningún pedido con ese número');
end $$;

create or replace function public.ac_push(p_token text, p_sub jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if (privado._ac_usuario(p_token)).usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  if p_sub is not null and (coalesce(p_sub->>'endpoint','') not like 'https://%' or p_sub->'keys'->>'p256dh' is null
     or p_sub->'keys'->>'auth' is null or length(p_sub::text)>3000) then return jsonb_build_object('ok',false,'error','datos'); end if;
  update privado.acuerdos_equipos set push=p_sub where token_hash=privado._ac_hash(p_token);
  return jsonb_build_object('ok',true);
end $$;

-- ===== Lectura =====
create or replace function public.ac_lista(p_token text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u privado.acuerdos_usuarios; e privado.acuerdos_equipos;
begin
  select * into e from privado.acuerdos_equipos where length(coalesce(p_token,''))=64 and token_hash=privado._ac_hash(p_token);
  if e.id is null or e.estado='quitado' then return jsonb_build_object('ok',false,'error','equipo'); end if;
  if e.estado='pendiente' then return jsonb_build_object('ok',false,'error','pendiente','codigo',e.codigo); end if;
  u:=privado._ac_usuario(p_token);
  if u.usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  return jsonb_build_object('ok',true,'hoy',privado._ac_hoy(),'usuario',u.nombre,'admin',u.admin,'push',e.push is not null,
    'config',(select jsonb_build_object('dias_antes',c.dias_antes,'mensaje_propietario',c.mensaje_propietario) from privado.acuerdos_config c),
    'acuerdos',coalesce((select jsonb_agg(privado._ac_json(a) order by a.fecha nulls last, a.creado desc) from privado.acuerdos a),'[]'::jsonb),
    'equipos',case when u.admin then coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'nombre',w.nombre,'equipo',q.equipo,
        'codigo',case when q.estado='pendiente' then q.codigo end,'estado',q.estado,'push',q.push is not null,'creado',q.creado,'este',q.id=e.id) order by q.creado desc)
      from privado.acuerdos_equipos q join privado.acuerdos_usuarios w on w.usuario=q.usuario
      where q.estado='habilitado' or (q.estado='pendiente' and q.creado>=now()-interval '1 day')),'[]'::jsonb) end);
end $$;

-- ===== Carga y seguimiento =====
create or replace function public.ac_guardar(p_token text, p_local integer, p_tipo text, p_hablado text, p_fecha date, p_monto numeric, p_charla date, p_avisar boolean, p_asunto text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u privado.acuerdos_usuarios; a privado.acuerdos; v_nom text; v_charla date; v_as text:=nullif(trim(coalesce(p_asunto,'')),'');
begin
  u:=privado._ac_usuario(p_token);
  if u.usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  select nombre into v_nom from public.locales where local=p_local;
  if not found then return jsonb_build_object('ok',false,'error','local'); end if;
  if length(trim(coalesce(p_hablado,''))) not between 1 and 2000 then return jsonb_build_object('ok',false,'error','texto'); end if;
  if p_tipo is null or p_tipo not in ('pago','otro','nota') then return jsonb_build_object('ok',false,'error','tipo'); end if;
  v_charla:=least(coalesce(p_charla,privado._ac_hoy()),privado._ac_hoy());
  if p_tipo<>'nota' and (p_fecha is null or p_fecha<v_charla) then return jsonb_build_object('ok',false,'error','fecha'); end if;
  if length(v_as)>140 or (p_tipo='otro' and coalesce(p_avisar,false) and v_as is null) then return jsonb_build_object('ok',false,'error','asunto'); end if;
  insert into privado.acuerdos(local,titular,tipo,hablado,charla,fecha,monto,avisar,asunto,creado_por)
    values(p_local,v_nom,p_tipo,trim(p_hablado),v_charla,case when p_tipo<>'nota' then p_fecha end,
      case when p_tipo='pago' and p_monto>0 then p_monto end,p_tipo<>'nota' and coalesce(p_avisar,false),case when p_tipo<>'nota' then v_as end,u.nombre) returning * into a;
  insert into privado.acuerdos_hist(acuerdo,quien,accion,fecha_nueva) values(a.id,u.nombre,'creado',a.fecha);
  return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a));
end $$;

-- p_accion: reprogramar (usa p_fecha) · cumplido · cancelado · reabrir · nota (usa p_texto) · mensaje (se abrió el WhatsApp)
--           avisar_si · avisar_no (prende o apaga el aviso a ese propietario)
create or replace function public.ac_mover(p_token text, p_id uuid, p_accion text, p_fecha date, p_texto text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u privado.acuerdos_usuarios; a privado.acuerdos; v_antes date; v_txt text:=nullif(left(trim(coalesce(p_texto,'')),1000),''); v_hist text;
begin
  u:=privado._ac_usuario(p_token);
  if u.usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  select * into a from privado.acuerdos where id=p_id for update;
  if a.id is null then return jsonb_build_object('ok',false,'error','no_esta'); end if;
  v_antes:=a.fecha;
  if p_accion='reprogramar' then
    if a.estado<>'pendiente' then return jsonb_build_object('ok',false,'error','cerrado'); end if;
    if a.tipo='nota' or p_fecha is null or p_fecha<privado._ac_hoy() then return jsonb_build_object('ok',false,'error','fecha'); end if;
    if p_fecha=a.fecha then return jsonb_build_object('ok',false,'error','misma'); end if;
    update privado.acuerdos set fecha=p_fecha where id=a.id returning * into a; v_hist:='reprogramado';
  elsif p_accion in ('cumplido','cancelado') then
    if a.estado<>'pendiente' then return jsonb_build_object('ok',false,'error','cerrado'); end if;
    update privado.acuerdos set estado=p_accion, cerrado_en=now(), cerrado_por=u.nombre where id=a.id returning * into a; v_hist:=p_accion;
  elsif p_accion='reabrir' then
    if a.estado='pendiente' then return jsonb_build_object('ok',false,'error','abierto'); end if;
    update privado.acuerdos set estado='pendiente', cerrado_en=null, cerrado_por=null where id=a.id returning * into a; v_hist:='reabierto';
  elsif p_accion='nota' then
    if v_txt is null then return jsonb_build_object('ok',false,'error','texto'); end if; v_hist:='nota';
  elsif p_accion='mensaje' then v_hist:='mensaje';
  elsif p_accion in ('avisar_si','avisar_no') then
    if p_accion='avisar_si' and a.tipo<>'pago' and a.asunto is null then return jsonb_build_object('ok',false,'error','asunto'); end if;
    update privado.acuerdos set avisar=(p_accion='avisar_si') where id=a.id returning * into a;
    return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a));
  else return jsonb_build_object('ok',false,'error','accion'); end if;
  insert into privado.acuerdos_hist(acuerdo,quien,accion,fecha_antes,fecha_nueva,texto)
    values(a.id,u.nombre,v_hist,case when v_hist='reprogramado' then v_antes end,case when v_hist='reprogramado' then a.fecha end,v_txt);
  return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a));
end $$;

create or replace function public.ac_config(p_token text, p_mensaje boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u privado.acuerdos_usuarios;
begin
  u:=privado._ac_usuario(p_token);
  if u.usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  if not u.admin then return jsonb_build_object('ok',false,'error','permiso'); end if;
  update privado.acuerdos_config set mensaje_propietario=coalesce(p_mensaje,false) where id;
  return jsonb_build_object('ok',true);
end $$;

-- ===== Recordatorio diario (lo llama /api/acuerdos-recordatorio con una clave que solo conoce el servidor) =====
-- La clave se guarda en privado.tokens con nombre='acuerdos'. Sin esa fila, no devuelve nada.
create or replace function privado._ac_secreto(p text) returns boolean
language sql stable security definer set search_path='' as $$
  select length(coalesce(p,''))>=32 and exists(select 1 from privado.tokens where nombre='acuerdos' and token=p)
$$;

create or replace function privado._ac_destino(d date) returns text
language sql stable set search_path='' as $$ select case d-privado._ac_hoy() when 0 then 'mismo_dia' when 1 then 'dia_antes' end $$;

create or replace function public.ac_recordatorios(p_secreto text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not privado._ac_secreto(p_secreto) then return jsonb_build_object('ok',false); end if;
  return jsonb_build_object('ok',true,
    'acuerdos',coalesce((select jsonb_agg((privado._ac_json(a)-'hist')||jsonb_build_object(
          'al_equipo',not exists(select 1 from privado.acuerdos_avisos v where v.acuerdo=a.id and v.fecha=a.fecha and v.destino='equipo'),
          'al_propietario',case when c.mensaje_propietario and privado._ac_avisable(a) and a.fecha-privado._ac_hoy()<=1
             and not exists(select 1 from privado.acuerdos_avisos v where v.acuerdo=a.id and v.fecha=a.fecha and v.destino=privado._ac_destino(a.fecha)) then privado._ac_destino(a.fecha) end,
          'celulares',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'endpoint',s.endpoint,'keys',jsonb_build_object('p256dh',s.p256dh,'auth',s.auth)))
             from public.push_subs s where s.local=a.local and s.activo),'[]'::jsonb)) order by a.fecha)
      from privado.acuerdos a, privado.acuerdos_config c
      where a.estado='pendiente' and a.fecha between privado._ac_hoy() and privado._ac_hoy()+c.dias_antes),'[]'::jsonb),
    'equipos',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'push',e.push))
      from privado.acuerdos_equipos e join privado.acuerdos_usuarios u on u.usuario=e.usuario
      where e.estado='habilitado' and u.activo and e.push is not null),'[]'::jsonb));
end $$;

-- Reserva el aviso antes de mandarlo, para que no salga dos veces. Devuelve true solo la primera vez.
create or replace function public.ac_recordatorio_tomar(p_secreto text, p_acuerdo uuid, p_fecha date, p_destino text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if not privado._ac_secreto(p_secreto) then return false; end if;
  if p_destino<>'equipo' and not exists(select 1 from privado.acuerdos a, privado.acuerdos_config c
     where a.id=p_acuerdo and a.fecha=p_fecha and privado._ac_destino(a.fecha)=p_destino and c.mensaje_propietario and privado._ac_avisable(a)) then return false; end if;
  insert into privado.acuerdos_avisos(acuerdo,fecha,destino) values(p_acuerdo,p_fecha,p_destino) on conflict do nothing;
  return found;
end $$;

create or replace function public.ac_recordatorio_fin(p_secreto text, p_acuerdo uuid, p_fecha date, p_destino text, p_equipos integer, p_bajas text[]) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not privado._ac_secreto(p_secreto) then return jsonb_build_object('ok',false); end if;
  if p_destino='equipo' then
    update privado.acuerdos_equipos set push=null where id::text=any(coalesce(p_bajas,'{}'::text[]));
    if coalesce(p_equipos,0)=0 then  -- no le llegó a nadie: mañana lo intenta de nuevo
      delete from privado.acuerdos_avisos where acuerdo=p_acuerdo and fecha=p_fecha and destino='equipo'; return jsonb_build_object('ok',true); end if;
  else
    update public.push_subs set activo=false where id::text=any(coalesce(p_bajas,'{}'::text[]));
    -- En Mi Local queda un aviso sin el monto, porque esa lista se puede leer con la clave pública.
    insert into public.notificaciones(id,local,titulo,cuerpo,url,fecha)
      select 'ac-'||encode(extensions.gen_random_bytes(8),'hex'),a.local,'Feria del Litoral','Te recordamos lo que acordaste con la administración para '||privado._ac_cuando(p_fecha)||'. Cualquier cosa, avisanos.','mi-local.html',now()
      from privado.acuerdos a where a.id=p_acuerdo;
  end if;
  update privado.acuerdos_avisos set equipos=coalesce(p_equipos,0) where acuerdo=p_acuerdo and fecha=p_fecha and destino=p_destino;
  insert into privado.acuerdos_hist(acuerdo,quien,accion,texto) values(p_acuerdo,'El Encargado',case p_destino when 'equipo' then 'aviso' else 'aviso_prop' end,coalesce(p_equipos,0)::text);
  return jsonb_build_object('ok',true);
end $$;

revoke all on function privado._ac_hoy(), privado._ac_hash(text), privado._ac_usuario(text), privado._ac_pagado(privado.acuerdos),
  privado._ac_json(privado.acuerdos), privado._ac_mensaje(privado.acuerdos), privado._ac_avisable(privado.acuerdos), privado._ac_fecha_larga(date), privado._ac_cuando(date), privado._ac_destino(date), privado.ac_habilitar(text), privado._ac_secreto(text) from public, anon, authenticated;
revoke all on function public.ac_pedir(text,text), public.ac_autorizar(text,uuid,boolean), public.ac_push(text,jsonb), public.ac_lista(text),
  public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text), public.ac_mover(text,uuid,text,date,text), public.ac_config(text,boolean),
  public.ac_recordatorios(text), public.ac_recordatorio_tomar(text,uuid,date,text), public.ac_recordatorio_fin(text,uuid,date,text,integer,text[]) from public;
grant execute on function public.ac_pedir(text,text), public.ac_autorizar(text,uuid,boolean), public.ac_push(text,jsonb), public.ac_lista(text),
  public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text), public.ac_mover(text,uuid,text,date,text), public.ac_config(text,boolean),
  public.ac_recordatorios(text), public.ac_recordatorio_tomar(text,uuid,date,text), public.ac_recordatorio_fin(text,uuid,date,text,integer,text[]) to anon, authenticated;

-- Para deshacer todo (borra también lo anotado):
--   drop function public.ac_pedir(text,text), public.ac_autorizar(text,uuid,boolean), public.ac_push(text,jsonb), public.ac_lista(text),
--     public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text), public.ac_mover(text,uuid,text,date,text), public.ac_config(text,boolean),
--     public.ac_recordatorios(text), public.ac_recordatorio_tomar(text,uuid,date,text), public.ac_recordatorio_fin(text,uuid,date,text,integer,text[]);
--   drop table privado.acuerdos_avisos, privado.acuerdos_hist, privado.acuerdos, privado.acuerdos_equipos, privado.acuerdos_usuarios, privado.acuerdos_config cascade;
