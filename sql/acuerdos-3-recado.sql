-- Acuerdos con los locales, tercera parte (va después de acuerdos-2-entrada.sql). Se puede correr más de una vez.
-- El local puede ver en Mi Local el resumen de lo que se habló. Aparte queda "interno": solo para la administración.
--   compartido = true  -> el local ve "hablado", la fecha, el monto y cómo quedó. Nunca ve "interno", las notas ni quién lo anotó.
--   compartido = false -> no lo ve. Todo lo anotado antes de este cambio queda así, hasta que alguien elija mostrarlo.
alter table privado.acuerdos add column if not exists compartido boolean not null default false;
alter table privado.acuerdos add column if not exists interno text;
alter table privado.acuerdos_hist drop constraint if exists acuerdos_hist_accion_check;
alter table privado.acuerdos_hist add constraint acuerdos_hist_accion_check
  check (accion in ('creado','reprogramado','cumplido','cancelado','reabierto','nota','mensaje','aviso','aviso_prop','compartido','oculto','corregido'));

create or replace function privado._ac_json(a privado.acuerdos) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('id',a.id,'local',a.local,'titular',a.titular,'tipo',a.tipo,'hablado',a.hablado,
    'charla',a.charla,'fecha',a.fecha,'monto',a.monto,'estado',a.estado,'creado',a.creado,'creado_por',a.creado_por,
    'cerrado_en',a.cerrado_en,'cerrado_por',a.cerrado_por,
    'dias',case when a.fecha is null then null else a.fecha-privado._ac_hoy() end,
    'pago',case when a.tipo='pago' and a.estado='pendiente' then privado._ac_pagado(a) end,
    'compartido',a.compartido,'interno',a.interno,
    'avisar',a.avisar,'asunto',a.asunto,'avisable',privado._ac_avisable(a),
    'mensaje',case when a.estado='pendiente' and a.fecha is not null and (a.tipo='pago' or a.asunto is not null) then privado._ac_mensaje(a) end,
    'avisos',(select jsonb_agg(jsonb_build_object('destino',v.destino,'cuando',v.cuando,'equipos',v.equipos) order by v.cuando) from privado.acuerdos_avisos v where v.acuerdo=a.id and v.fecha=a.fecha and v.destino<>'equipo'),
    'con_avisos',exists(select 1 from public.push_subs s where s.local=a.local and s.activo),
    'hist',coalesce((select jsonb_agg(jsonb_build_object('cuando',h.cuando,'quien',h.quien,'accion',h.accion,
        'antes',h.fecha_antes,'nueva',h.fecha_nueva,'texto',h.texto) order by h.id)
      from privado.acuerdos_hist h where h.acuerdo=a.id),'[]'::jsonb))
$$;

create or replace function public.ac_guardar(p_token text, p_local integer, p_tipo text, p_hablado text, p_fecha date, p_monto numeric, p_charla date, p_avisar boolean, p_asunto text, p_compartir boolean, p_interno text) returns jsonb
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
  if length(p_interno)>2000 then return jsonb_build_object('ok',false,'error','texto'); end if;
  insert into privado.acuerdos(local,titular,tipo,hablado,charla,fecha,monto,avisar,asunto,creado_por,compartido,interno)
    values(p_local,v_nom,p_tipo,trim(p_hablado),v_charla,case when p_tipo<>'nota' then p_fecha end,
      case when p_tipo='pago' and p_monto>0 then p_monto end,p_tipo<>'nota' and coalesce(p_avisar,false),case when p_tipo<>'nota' then v_as end,u.nombre,
      coalesce(p_compartir,false),nullif(trim(coalesce(p_interno,'')),'')) returning * into a;
  insert into privado.acuerdos_hist(acuerdo,quien,accion,fecha_nueva) values(a.id,u.nombre,'creado',a.fecha);
  return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a));
end $$;

-- Las páginas que quedaron abiertas con la versión anterior siguen guardando: lo que cargan queda interno.
create or replace function public.ac_guardar(p_token text, p_local integer, p_tipo text, p_hablado text, p_fecha date, p_monto numeric, p_charla date, p_avisar boolean, p_asunto text) returns jsonb
language sql security definer set search_path='' as $$
  select public.ac_guardar(p_token,p_local,p_tipo,p_hablado,p_fecha,p_monto,p_charla,p_avisar,p_asunto,false,null::text)
$$;

-- Mostrarle al local el resumen (con el texto que se revisó), corregirlo o dejar de mostrarlo.
create or replace function public.ac_recado(p_token text, p_id uuid, p_mostrar boolean, p_texto text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u privado.acuerdos_usuarios; a privado.acuerdos; v text:=trim(coalesce(p_texto,'')); v_acc text; v_antes text;
begin
  u:=privado._ac_usuario(p_token);
  if u.usuario is null then return jsonb_build_object('ok',false,'error','equipo'); end if;
  select * into a from privado.acuerdos where id=p_id for update;
  if a.id is null then return jsonb_build_object('ok',false,'error','no_esta'); end if;
  if coalesce(p_mostrar,false) then
    if length(v) not between 1 and 2000 then return jsonb_build_object('ok',false,'error','texto'); end if;
    if a.compartido and v=a.hablado then return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a)); end if;
    v_acc:=case when a.compartido then 'corregido' else 'compartido' end;
    if v<>a.hablado then
      if a.compartido then v_antes:='Antes decía: '||left(a.hablado,900);
      else a.interno:=concat_ws(chr(10),a.interno,a.hablado); end if; -- lo que era interno no se pierde ni se muestra
    end if;
    update privado.acuerdos set compartido=true, hablado=v, interno=a.interno where id=a.id returning * into a;
  else
    if not a.compartido then return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a)); end if;
    v_acc:='oculto'; update privado.acuerdos set compartido=false where id=a.id returning * into a;
  end if;
  insert into privado.acuerdos_hist(acuerdo,quien,accion,texto) values(a.id,u.nombre,v_acc,v_antes);
  return jsonb_build_object('ok',true,'acuerdo',privado._ac_json(a));
end $$;

-- Lo que ve el local en Mi Local, con su número y su clave. Solo lo suyo y solo lo compartido.
-- Si cambió el inquilino, el nuevo no ve lo que se habló con el anterior. Lo cerrado se ve 90 días.
create or replace function public.ac_mi_local(p_local integer, p_clave text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not coalesce(public._ia_clave_ok(p_local,p_clave),false) then return jsonb_build_object('ok',false); end if;
  return jsonb_build_object('ok',true,'hoy',privado._ac_hoy(),'acuerdos',coalesce((
    select jsonb_agg(jsonb_build_object('id',a.id,'tipo',a.tipo,'resumen',a.hablado,'charla',a.charla,'fecha',a.fecha,'monto',a.monto,'estado',a.estado,
        'cerrado',(a.cerrado_en at time zone 'America/Argentina/Cordoba')::date,
        'antes',(select h.fecha_antes from privado.acuerdos_hist h where h.acuerdo=a.id and h.accion='reprogramado' order by h.id desc limit 1),
        'pagado',a.tipo='pago' and a.estado='pendiente' and a.monto is not null and (privado._ac_pagado(a)->>'pagado')::numeric>=a.monto)
      order by a.estado<>'pendiente', a.fecha nulls last, a.creado desc)
    from privado.acuerdos a join public.locales l on l.local=a.local
    where a.local=p_local and a.compartido and lower(trim(coalesce(l.nombre,'')))=lower(trim(coalesce(a.titular,'')))
      and (a.estado='pendiente' or a.cerrado_en>now()-interval '90 days')),'[]'::jsonb));
end $$;

revoke all on function privado._ac_json(privado.acuerdos) from public, anon, authenticated;
revoke all on function public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text,boolean,text), public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text),
  public.ac_recado(text,uuid,boolean,text), public.ac_mi_local(integer,text) from public;
grant execute on function public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text,boolean,text), public.ac_guardar(text,integer,text,text,date,numeric,date,boolean,text),
  public.ac_recado(text,uuid,boolean,text), public.ac_mi_local(integer,text) to anon, authenticated;
