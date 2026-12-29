-- Acuerdos con los locales, segunda parte (va después de acuerdos.sql). Se puede correr más de una vez.
-- Se entra con el usuario y PIN de El Encargado: ya no hace falta que Roberto autorice cada equipo.
-- El PIN se controla acá, contra una versión cifrada que se carga a mano en la base (columna "pin").
-- Si se cambia un PIN en admin.html, hay que cargar también el nuevo acá.
-- Las tablas siguen cerradas: sin usuario y PIN correctos, las funciones no devuelven nada.
alter table privado.acuerdos_usuarios add column if not exists pin text;
alter table privado.acuerdos_usuarios add column if not exists fallos integer not null default 0;
alter table privado.acuerdos_usuarios add column if not exists fallo_en timestamptz;

create or replace function public.ac_entrar(p_usuario text, p_pin text, p_equipo text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u privado.acuerdos_usuarios; v_token text;
begin
  select * into u from privado.acuerdos_usuarios where usuario=lower(trim(p_usuario)) and activo for update;
  if u.usuario is null or u.pin is null then return jsonb_build_object('ok',false,'error','pin'); end if;
  -- Después de 20 intentos errados seguidos, ese usuario espera 10 minutos (los equipos que ya entraron siguen andando).
  if u.fallos>=20 and u.fallo_en>now()-interval '10 minutes' then return jsonb_build_object('ok',false,'error','espera'); end if;
  if length(coalesce(p_pin,'')) not between 1 and 72 or extensions.crypt(p_pin,u.pin)<>u.pin then
    update privado.acuerdos_usuarios set fallo_en=now(),
      fallos=case when fallo_en>now()-interval '10 minutes' then fallos+1 else 1 end where usuario=u.usuario;
    return jsonb_build_object('ok',false,'error','pin');
  end if;
  update privado.acuerdos_usuarios set fallos=0, fallo_en=null where usuario=u.usuario;
  -- Quedan los 20 equipos más nuevos de cada usuario y los que reciben avisos; un equipo borrado vuelve a entrar solo.
  delete from privado.acuerdos_equipos where usuario=u.usuario and push is null and id not in
    (select id from privado.acuerdos_equipos where usuario=u.usuario and push is null order by creado desc limit 19);
  v_token:=encode(extensions.gen_random_bytes(32),'hex');
  insert into privado.acuerdos_equipos(usuario,token_hash,codigo,equipo,estado,autorizado_por,autorizado_en)
    values(u.usuario,privado._ac_hash(v_token),'',left(coalesce(p_equipo,''),60),'habilitado','PIN',now());
  return jsonb_build_object('ok',true,'token',v_token);
end $$;
revoke all on function public.ac_entrar(text,text,text) from public;
grant execute on function public.ac_entrar(text,text,text) to anon, authenticated;

-- El pedido con número ya no se usa.
drop function if exists public.ac_pedir(text,text);
drop function if exists privado.ac_habilitar(text);
delete from privado.acuerdos_equipos where estado='pendiente';
