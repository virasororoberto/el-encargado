-- =====================================================================
-- Mi Caja · caja, ventas y stock para cada local (dentro de Mi Local)
-- Todo vive en el esquema privado "mi_caja": las tablas tienen RLS activo
-- y ningún rol público puede leerlas. La app solo entra por las funciones
-- mc_* (public), que validan la sesión de cada local en cada llamada.
-- El panel de El Encargado NO tiene acceso a estos datos.
-- Se puede correr más de una vez.
-- =====================================================================

create schema if not exists mi_caja;
revoke all on schema mi_caja from public, anon, authenticated;

-- ---------- Tablas ----------
create table if not exists mi_caja.cuentas (
  local          integer primary key,
  usuario        text unique,
  pass_hash      text,
  activacion_hash text,
  activado       boolean not null default false,
  aviso_cierre   boolean not null default false,
  creado         timestamptz not null default now()
);

create table if not exists mi_caja.empleados (
  id           uuid primary key default gen_random_uuid(),
  local        integer not null references mi_caja.cuentas(local) on delete cascade,
  nombre       text not null,
  pin_hash     text not null,
  puede_gastos boolean not null default false,
  activo       boolean not null default true,
  creado       timestamptz not null default now()
);
create index if not exists empleados_local on mi_caja.empleados(local);

create table if not exists mi_caja.sesiones (
  token_hash  text primary key,
  local       integer not null references mi_caja.cuentas(local) on delete cascade,
  rol         text not null check (rol in ('dueno','empleado')),
  empleado_id uuid references mi_caja.empleados(id) on delete cascade,
  creado      timestamptz not null default now(),
  vence       timestamptz not null default now() + interval '60 days',
  ultimo_uso  timestamptz not null default now()
);

create table if not exists mi_caja.ingresos (
  id          bigserial primary key,
  local       integer not null,
  quien       text,
  rol         text,
  ok          boolean not null,
  dispositivo text,
  fecha       timestamptz not null default now()
);
create index if not exists ingresos_local on mi_caja.ingresos(local, fecha desc);

create table if not exists mi_caja.intentos (
  id     bigserial primary key,
  clave  text not null,
  fecha  timestamptz not null default now()
);
create index if not exists intentos_clave on mi_caja.intentos(clave, fecha);

create table if not exists mi_caja.productos (
  id          uuid primary key default gen_random_uuid(),
  local       integer not null references mi_caja.cuentas(local) on delete cascade,
  nombre      text not null,
  rubro       text,
  talle       text,
  color       text,
  codigo      text,
  precio      numeric not null default 0,
  costo       numeric,
  stock       numeric not null default 0,
  stock_min   numeric,
  sugerido    boolean not null default false,
  activo      boolean not null default true,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);
create index if not exists productos_local on mi_caja.productos(local);

create table if not exists mi_caja.cajas (
  id                uuid primary key default gen_random_uuid(),
  local             integer not null references mi_caja.cuentas(local) on delete cascade,
  abierta_en        timestamptz not null default now(),
  abierta_por       text,
  monto_inicial     numeric not null default 0,
  cerrada_en        timestamptz,
  cerrada_por       text,
  efectivo_esperado numeric,
  efectivo_contado  numeric,
  diferencia        numeric,
  motivo            text,
  aviso_enviado     boolean not null default false
);
create index if not exists cajas_local on mi_caja.cajas(local, abierta_en desc);
create unique index if not exists una_caja_abierta on mi_caja.cajas(local) where cerrada_en is null;

create table if not exists mi_caja.ventas (
  id        uuid primary key default gen_random_uuid(),
  local     integer not null references mi_caja.cuentas(local) on delete cascade,
  caja_id   uuid not null references mi_caja.cajas(id),
  fecha     timestamptz not null default now(),
  vendedor  text,
  subtotal  numeric not null,
  descuento numeric not null default 0,
  total     numeric not null,
  estado    text not null default 'ok' check (estado in ('ok','anulacion_pedida','anulada')),
  motivo_anulacion text
);
create index if not exists ventas_local on mi_caja.ventas(local, fecha desc);

create table if not exists mi_caja.venta_items (
  id          bigserial primary key,
  venta_id    uuid not null references mi_caja.ventas(id) on delete cascade,
  producto_id uuid references mi_caja.productos(id) on delete set null,
  descripcion text not null,
  cantidad    numeric not null default 1,
  precio      numeric not null,
  costo       numeric
);

create table if not exists mi_caja.venta_pagos (
  id       bigserial primary key,
  venta_id uuid not null references mi_caja.ventas(id) on delete cascade,
  medio    text not null check (medio in ('efectivo','transferencia','debito','credito','qr')),
  monto    numeric not null
);

create table if not exists mi_caja.movimientos (
  id      uuid primary key default gen_random_uuid(),
  local   integer not null references mi_caja.cuentas(local) on delete cascade,
  caja_id uuid not null references mi_caja.cajas(id),
  fecha   timestamptz not null default now(),
  tipo    text not null check (tipo in ('gasto','retiro')),
  monto   numeric not null,
  detalle text,
  quien   text
);

create table if not exists mi_caja.push_subs (
  endpoint text primary key,
  local    integer not null references mi_caja.cuentas(local) on delete cascade,
  p256dh   text not null,
  auth     text not null,
  creado   timestamptz not null default now()
);

do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname='mi_caja' loop
    execute format('alter table mi_caja.%I enable row level security', t);
    execute format('revoke all on mi_caja.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------- Ayudas internas ----------
create or replace function mi_caja._hash(p text) returns text
language sql immutable set search_path = extensions as $$
  select encode(digest(coalesce(p,''), 'sha256'), 'hex')
$$;

create or replace function mi_caja._nuevo_token() returns text
language sql volatile set search_path = extensions as $$
  select encode(gen_random_bytes(32), 'hex')
$$;

create or replace function mi_caja._bloqueado(p_clave text) returns boolean
language sql stable set search_path = mi_caja as $$
  select count(*) >= 6 from mi_caja.intentos
  where clave = p_clave and fecha > now() - interval '15 minutes'
$$;

-- Devuelve la sesión válida o corta con error
create or replace function mi_caja._sesion(p_token text)
returns mi_caja.sesiones
language plpgsql set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  select * into s from mi_caja.sesiones
   where token_hash = mi_caja._hash(p_token) and vence > now();
  if not found then raise exception 'SESION_VENCIDA'; end if;
  if s.rol = 'empleado' and not exists (
      select 1 from mi_caja.empleados where id = s.empleado_id and activo) then
    raise exception 'SESION_VENCIDA';
  end if;
  update mi_caja.sesiones set ultimo_uso = now() where token_hash = s.token_hash;
  return s;
end $$;

create or replace function mi_caja._quien(s mi_caja.sesiones) returns text
language sql stable set search_path = mi_caja as $$
  select case when s.rol = 'dueno' then 'Dueño'
              else coalesce((select nombre from mi_caja.empleados where id = s.empleado_id), 'Empleado') end
$$;

create or replace function mi_caja._solo_dueno(s mi_caja.sesiones) returns void
language plpgsql as $$
begin
  if s.rol <> 'dueno' then raise exception 'SOLO_DUENO'; end if;
end $$;

create or replace function mi_caja._caja_abierta(p_local integer) returns mi_caja.cajas
language sql stable set search_path = mi_caja as $$
  select * from mi_caja.cajas where local = p_local and cerrada_en is null limit 1
$$;

-- Resumen de una caja (para la pantalla y el cierre)
create or replace function mi_caja._resumen_caja(p_caja uuid) returns jsonb
language sql stable set search_path = mi_caja as $$
  with c as (select * from mi_caja.cajas where id = p_caja),
  v as (select * from mi_caja.ventas where caja_id = p_caja and estado <> 'anulada'),
  p as (select vp.medio, sum(vp.monto) m from mi_caja.venta_pagos vp join v on v.id = vp.venta_id group by vp.medio),
  g as (select coalesce(sum(monto) filter (where tipo='gasto'),0) gastos,
               coalesce(sum(monto) filter (where tipo='retiro'),0) retiros
          from mi_caja.movimientos where caja_id = p_caja)
  select jsonb_build_object(
    'id', c.id, 'abierta_en', c.abierta_en, 'abierta_por', c.abierta_por,
    'monto_inicial', c.monto_inicial, 'cerrada_en', c.cerrada_en, 'cerrada_por', c.cerrada_por,
    'efectivo_contado', c.efectivo_contado, 'diferencia', c.diferencia, 'motivo', c.motivo,
    'ventas_cantidad', (select count(*) from v),
    'ventas_total', (select coalesce(sum(total),0) from v),
    'por_medio', coalesce((select jsonb_object_agg(medio, m) from p), '{}'::jsonb),
    'gastos', g.gastos, 'retiros', g.retiros,
    'efectivo_esperado', c.monto_inicial + coalesce((select m from p where medio='efectivo'),0) - g.gastos - g.retiros
  ) from c, g
$$;

-- ---------- Entrada ----------
-- La Feria genera el código de activación de un local (solo desde el SQL de la Feria, no desde la app)
create or replace function mi_caja.generar_activacion(p_local integer) returns text
language plpgsql set search_path = mi_caja, extensions as $$
declare cod text := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
begin
  insert into mi_caja.cuentas(local, activacion_hash, activado)
  values (p_local, mi_caja._hash(cod), false)
  on conflict (local) do update set activacion_hash = excluded.activacion_hash
    where mi_caja.cuentas.activado = false;
  if exists (select 1 from mi_caja.cuentas where local = p_local and activado) then
    raise exception 'El local % ya activó su cuenta', p_local;
  end if;
  return cod;
end $$;
revoke all on function mi_caja.generar_activacion(integer) from public, anon, authenticated;

create or replace function public.mc_activar(p_local integer, p_codigo text, p_usuario text, p_pass text, p_disp text default null)
returns jsonb language plpgsql security definer set search_path = mi_caja, extensions as $$
declare c mi_caja.cuentas; tok text; u text := lower(trim(coalesce(p_usuario,'')));
begin
  if mi_caja._bloqueado('act:'||p_local) then return jsonb_build_object('ok',false,'error','Demasiados intentos. Probá de nuevo en 15 minutos.'); end if;
  select * into c from mi_caja.cuentas where local = p_local;
  if not found or c.activado or c.activacion_hash is null
     or c.activacion_hash <> mi_caja._hash(upper(trim(coalesce(p_codigo,'')))) then
    insert into mi_caja.intentos(clave) values ('act:'||p_local);
    return jsonb_build_object('ok',false,'error','El código no es correcto o ya se usó.');
  end if;
  if u !~ '^[a-z0-9._-]{3,30}$' then return jsonb_build_object('ok',false,'error','El usuario tiene que tener entre 3 y 30 letras o números, sin espacios.'); end if;
  if length(coalesce(p_pass,'')) < 6 then return jsonb_build_object('ok',false,'error','La contraseña tiene que tener al menos 6 caracteres.'); end if;
  if exists (select 1 from mi_caja.cuentas where usuario = u) then return jsonb_build_object('ok',false,'error','Ese usuario ya existe. Elegí otro.'); end if;
  update mi_caja.cuentas set usuario = u, pass_hash = crypt(p_pass, gen_salt('bf')), activado = true, activacion_hash = null
   where local = p_local;
  tok := mi_caja._nuevo_token();
  insert into mi_caja.sesiones(token_hash, local, rol) values (mi_caja._hash(tok), p_local, 'dueno');
  insert into mi_caja.ingresos(local, quien, rol, ok, dispositivo) values (p_local, 'Dueño (activación)', 'dueno', true, left(p_disp,200));
  return jsonb_build_object('ok',true,'token',tok);
end $$;

create or replace function public.mc_login_dueno(p_usuario text, p_pass text, p_disp text default null)
returns jsonb language plpgsql security definer set search_path = mi_caja, extensions as $$
declare c mi_caja.cuentas; tok text; u text := lower(trim(coalesce(p_usuario,'')));
begin
  if mi_caja._bloqueado('u:'||u) then return jsonb_build_object('ok',false,'error','Demasiados intentos. Probá de nuevo en 15 minutos.'); end if;
  select * into c from mi_caja.cuentas where usuario = u and activado;
  if not found or c.pass_hash <> crypt(coalesce(p_pass,''), c.pass_hash) then
    insert into mi_caja.intentos(clave) values ('u:'||u);
    if found then insert into mi_caja.ingresos(local, quien, rol, ok, dispositivo) values (c.local, 'Dueño', 'dueno', false, left(p_disp,200)); end if;
    return jsonb_build_object('ok',false,'error','Usuario o contraseña incorrectos.');
  end if;
  tok := mi_caja._nuevo_token();
  insert into mi_caja.sesiones(token_hash, local, rol) values (mi_caja._hash(tok), c.local, 'dueno');
  insert into mi_caja.ingresos(local, quien, rol, ok, dispositivo) values (c.local, 'Dueño', 'dueno', true, left(p_disp,200));
  return jsonb_build_object('ok',true,'token',tok);
end $$;

create or replace function public.mc_login_empleado(p_local integer, p_pin text, p_disp text default null)
returns jsonb language plpgsql security definer set search_path = mi_caja, extensions as $$
declare e mi_caja.empleados; tok text;
begin
  if mi_caja._bloqueado('pin:'||p_local) then return jsonb_build_object('ok',false,'error','Demasiados intentos. Probá de nuevo en 15 minutos.'); end if;
  select * into e from mi_caja.empleados
   where local = p_local and activo and pin_hash = crypt(coalesce(p_pin,''), pin_hash) limit 1;
  if not found then
    insert into mi_caja.intentos(clave) values ('pin:'||p_local);
    return jsonb_build_object('ok',false,'error','PIN incorrecto.');
  end if;
  tok := mi_caja._nuevo_token();
  insert into mi_caja.sesiones(token_hash, local, rol, empleado_id, vence)
  values (mi_caja._hash(tok), p_local, 'empleado', e.id, now() + interval '30 days');
  insert into mi_caja.ingresos(local, quien, rol, ok, dispositivo) values (p_local, e.nombre, 'empleado', true, left(p_disp,200));
  return jsonb_build_object('ok',true,'token',tok);
end $$;

create or replace function public.mc_salir(p_token text) returns jsonb
language sql security definer set search_path = mi_caja, extensions as $$
  delete from mi_caja.sesiones where token_hash = mi_caja._hash(p_token);
  select jsonb_build_object('ok', true);
$$;

create or replace function public.mc_estado(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, public, extensions as $$
declare s mi_caja.sesiones; c mi_caja.cajas; cu mi_caja.cuentas; nom text; puede boolean := true;
begin
  s := mi_caja._sesion(p_token);
  select * into cu from mi_caja.cuentas where local = s.local;
  select coalesce(nullif(trim(t.titulo),''), l.nombre) into nom
    from public.locales l left join public.tiendas t on t.local = l.local where l.local = s.local limit 1;
  if s.rol = 'empleado' then select puede_gastos into puede from mi_caja.empleados where id = s.empleado_id; end if;
  c := mi_caja._caja_abierta(s.local);
  return jsonb_build_object('ok',true,'local',s.local,'nombre',coalesce(nom,'Local '||s.local),
    'rol',s.rol,'quien',mi_caja._quien(s),'puede_gastos',puede,'aviso_cierre',cu.aviso_cierre,
    'usuario', case when s.rol='dueno' then cu.usuario end,
    'caja', case when c.id is null then null else mi_caja._resumen_caja(c.id) end,
    'sugeridos', case when s.rol='dueno' then (select count(*) from mi_caja.productos where local=s.local and sugerido and activo) else 0 end,
    'anulaciones', case when s.rol='dueno' then (select count(*) from mi_caja.ventas where local=s.local and estado='anulacion_pedida') else 0 end);
exception when others then
  return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- ---------- Caja ----------
create or replace function public.mc_caja_abrir(p_token text, p_monto numeric) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; v_id uuid;
begin
  s := mi_caja._sesion(p_token);
  if (mi_caja._caja_abierta(s.local)).id is not null then return jsonb_build_object('ok',false,'error','La caja ya está abierta.'); end if;
  insert into mi_caja.cajas(local, abierta_por, monto_inicial) values (s.local, mi_caja._quien(s), greatest(coalesce(p_monto,0),0)) returning cajas.id into v_id;
  return jsonb_build_object('ok',true,'caja',mi_caja._resumen_caja(v_id));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_caja_cerrar(p_token text, p_contado numeric, p_motivo text default null) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; c mi_caja.cajas; r jsonb; esp numeric;
begin
  s := mi_caja._sesion(p_token);
  c := mi_caja._caja_abierta(s.local);
  if c.id is null then return jsonb_build_object('ok',false,'error','No hay una caja abierta.'); end if;
  r := mi_caja._resumen_caja(c.id);
  esp := (r->>'efectivo_esperado')::numeric;
  update mi_caja.cajas set cerrada_en = now(), cerrada_por = mi_caja._quien(s), efectivo_esperado = esp,
    efectivo_contado = coalesce(p_contado,0), diferencia = coalesce(p_contado,0) - esp, motivo = nullif(trim(coalesce(p_motivo,'')),'')
   where id = c.id;
  return jsonb_build_object('ok',true,'caja',mi_caja._resumen_caja(c.id));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_caja_actual(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; c mi_caja.cajas;
begin
  s := mi_caja._sesion(p_token);
  c := mi_caja._caja_abierta(s.local);
  if c.id is null then return jsonb_build_object('ok',true,'caja',null); end if;
  return jsonb_build_object('ok',true,'caja',mi_caja._resumen_caja(c.id),
    'ventas', coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'fecha',v.fecha,'total',v.total,'estado',v.estado,'vendedor',v.vendedor,
        'detalle',(select string_agg(case when i.cantidad<>1 then i.cantidad::text||' x ' else '' end || i.descripcion, ', ') from mi_caja.venta_items i where i.venta_id=v.id),
        'medios',(select string_agg(distinct p.medio, ', ') from mi_caja.venta_pagos p where p.venta_id=v.id)) order by v.fecha desc)
      from mi_caja.ventas v where v.caja_id = c.id), '[]'::jsonb),
    'movimientos', coalesce((select jsonb_agg(jsonb_build_object('fecha',m.fecha,'tipo',m.tipo,'monto',m.monto,'detalle',m.detalle,'quien',m.quien) order by m.fecha desc)
      from mi_caja.movimientos m where m.caja_id = c.id), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_movimiento(p_token text, p_tipo text, p_monto numeric, p_detalle text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; c mi_caja.cajas;
begin
  s := mi_caja._sesion(p_token);
  if p_tipo not in ('gasto','retiro') then return jsonb_build_object('ok',false,'error','Tipo inválido.'); end if;
  if s.rol = 'empleado' then
    if p_tipo = 'retiro' then return jsonb_build_object('ok',false,'error','Solo el dueño puede hacer retiros.'); end if;
    if not (select puede_gastos from mi_caja.empleados where id = s.empleado_id) then
      return jsonb_build_object('ok',false,'error','Tu usuario no tiene permiso para cargar gastos.'); end if;
  end if;
  if coalesce(p_monto,0) <= 0 then return jsonb_build_object('ok',false,'error','Poné un monto mayor a cero.'); end if;
  c := mi_caja._caja_abierta(s.local);
  if c.id is null then return jsonb_build_object('ok',false,'error','Primero abrí la caja.'); end if;
  insert into mi_caja.movimientos(local, caja_id, tipo, monto, detalle, quien)
  values (s.local, c.id, p_tipo, p_monto, nullif(trim(coalesce(p_detalle,'')),''), mi_caja._quien(s));
  return jsonb_build_object('ok',true,'caja',mi_caja._resumen_caja(c.id));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- ---------- Productos ----------
create or replace function public.mc_productos(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token);
  return jsonb_build_object('ok',true,'productos', coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'nombre',nombre,'rubro',rubro,'talle',talle,'color',color,'codigo',codigo,'precio',precio,
      'costo', case when s.rol='dueno' then costo end,
      'stock',stock,'stock_min',stock_min,'sugerido',sugerido) order by sugerido desc, lower(nombre), talle)
    from mi_caja.productos where local = s.local and activo), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_producto_guardar(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; pid uuid := nullif(p->>'id','')::uuid;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  if coalesce(trim(p->>'nombre'),'') = '' then return jsonb_build_object('ok',false,'error','Poné el nombre del producto.'); end if;
  if pid is null then
    insert into mi_caja.productos(local,nombre,rubro,talle,color,codigo,precio,costo,stock,stock_min)
    values (s.local, trim(p->>'nombre'), nullif(trim(p->>'rubro'),''), nullif(trim(p->>'talle'),''), nullif(trim(p->>'color'),''),
            nullif(trim(p->>'codigo'),''), coalesce(nullif(p->>'precio','')::numeric,0), nullif(p->>'costo','')::numeric,
            coalesce(nullif(p->>'stock','')::numeric,0), nullif(p->>'stock_min','')::numeric) returning id into pid;
  else
    update mi_caja.productos set nombre=trim(p->>'nombre'), rubro=nullif(trim(p->>'rubro'),''), talle=nullif(trim(p->>'talle'),''),
      color=nullif(trim(p->>'color'),''), codigo=nullif(trim(p->>'codigo'),''), precio=coalesce(nullif(p->>'precio','')::numeric,0),
      costo=nullif(p->>'costo','')::numeric, stock=coalesce(nullif(p->>'stock','')::numeric,0), stock_min=nullif(p->>'stock_min','')::numeric,
      sugerido=false, actualizado=now()
     where id = pid and local = s.local;
    if not found then return jsonb_build_object('ok',false,'error','No se encontró el producto.'); end if;
  end if;
  return jsonb_build_object('ok',true,'id',pid);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_producto_borrar(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  update mi_caja.productos set activo = false, actualizado = now() where id = p_id and local = s.local;
  return jsonb_build_object('ok',true);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- Carga desde la planilla modelo (filas ya leídas en el celular)
create or replace function public.mc_importar(p_token text, p_filas jsonb) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; f jsonb; n integer := 0; omit integer := 0;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  if jsonb_array_length(coalesce(p_filas,'[]'::jsonb)) > 3000 then return jsonb_build_object('ok',false,'error','Máximo 3000 filas por vez.'); end if;
  for f in select * from jsonb_array_elements(coalesce(p_filas,'[]'::jsonb)) loop
    if coalesce(trim(f->>'nombre'),'') = '' then omit := omit + 1; continue; end if;
    begin
      insert into mi_caja.productos(local,nombre,rubro,talle,color,codigo,precio,costo,stock,stock_min)
      values (s.local, left(trim(f->>'nombre'),120), nullif(trim(f->>'rubro'),''), nullif(trim(f->>'talle'),''), nullif(trim(f->>'color'),''),
              nullif(trim(f->>'codigo'),''), coalesce(nullif(f->>'precio','')::numeric,0), nullif(f->>'costo','')::numeric,
              coalesce(nullif(f->>'stock','')::numeric,0), nullif(f->>'stock_min','')::numeric);
      n := n + 1;
    exception when others then omit := omit + 1;
    end;
  end loop;
  return jsonb_build_object('ok',true,'cargados',n,'omitidos',omit);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- Trae los productos de la tienda del local en Mi Local (una fila por talle, stock en 0)
create or replace function public.mc_traer_tienda(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, public, extensions as $$
declare s mi_caja.sesiones; n integer := 0; r record; t text;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  for r in select titulo, precio, talles from public.productos
            where local = s.local and upper(coalesce(estado,'')) <> 'ELIMINADO' and coalesce(trim(titulo),'') <> '' loop
    if coalesce(trim(r.talles),'') = '' then
      if not exists (select 1 from mi_caja.productos where local=s.local and activo and lower(nombre)=lower(trim(r.titulo)) and talle is null) then
        insert into mi_caja.productos(local,nombre,precio,stock) values (s.local, trim(r.titulo), coalesce(r.precio,0), 0); n := n + 1;
      end if;
    else
      foreach t in array regexp_split_to_array(r.talles, '\s*[,;/]\s*') loop
        t := trim(t);
        continue when t = '';
        if not exists (select 1 from mi_caja.productos where local=s.local and activo and lower(nombre)=lower(trim(r.titulo)) and talle = t) then
          insert into mi_caja.productos(local,nombre,talle,precio,stock) values (s.local, trim(r.titulo), t, coalesce(r.precio,0), 0); n := n + 1;
        end if;
      end loop;
    end if;
  end loop;
  return jsonb_build_object('ok',true,'cargados',n);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- ---------- Ventas ----------
-- p_items: [{producto_id?, descripcion, cantidad, precio}]  p_pagos: [{medio, monto}]
create or replace function public.mc_vender(p_token text, p_items jsonb, p_pagos jsonb, p_descuento numeric default 0) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; c mi_caja.cajas; vid uuid; it jsonb; pg jsonb; sub numeric := 0; tot numeric; pagado numeric := 0;
        prod mi_caja.productos; pid uuid; cant numeric; pre numeric; descr text;
begin
  s := mi_caja._sesion(p_token);
  c := mi_caja._caja_abierta(s.local);
  if c.id is null then return jsonb_build_object('ok',false,'error','Primero abrí la caja.'); end if;
  if jsonb_array_length(coalesce(p_items,'[]'::jsonb)) = 0 then return jsonb_build_object('ok',false,'error','La venta no tiene nada cargado.'); end if;
  for it in select * from jsonb_array_elements(p_items) loop
    if coalesce(nullif(it->>'precio','')::numeric,0) <= 0 then
      return jsonb_build_object('ok',false,'error','Falta el precio de '||coalesce(nullif(trim(it->>'descripcion'),''),'un producto')||'.');
    end if;
    sub := sub + coalesce(nullif(it->>'cantidad','')::numeric,1) * coalesce(nullif(it->>'precio','')::numeric,0);
  end loop;
  tot := greatest(sub - coalesce(p_descuento,0), 0);
  for pg in select * from jsonb_array_elements(coalesce(p_pagos,'[]'::jsonb)) loop
    pagado := pagado + coalesce(nullif(pg->>'monto','')::numeric,0);
  end loop;
  if abs(pagado - tot) > 0.5 then return jsonb_build_object('ok',false,'error','Los pagos no suman el total de la venta.'); end if;
  insert into mi_caja.ventas(local, caja_id, vendedor, subtotal, descuento, total)
  values (s.local, c.id, mi_caja._quien(s), sub, coalesce(p_descuento,0), tot) returning id into vid;
  for it in select * from jsonb_array_elements(p_items) loop
    pid := nullif(it->>'producto_id','')::uuid;
    cant := coalesce(nullif(it->>'cantidad','')::numeric,1);
    pre := coalesce(nullif(it->>'precio','')::numeric,0);
    descr := left(trim(coalesce(it->>'descripcion','Venta')),160);
    prod := null;
    if pid is not null then
      select * into prod from mi_caja.productos where id = pid and local = s.local;
      if found then
        update mi_caja.productos set stock = stock - cant, actualizado = now() where id = pid;
        -- Sin precio cargado: el precio que pusieron al vender queda como precio del artículo
        -- (para todos los talles y colores de ese artículo que sigan sin precio).
        if coalesce(prod.precio,0) = 0 and pre > 0 then
          update mi_caja.productos set precio = pre, actualizado = now()
           where local = s.local and activo and coalesce(precio,0) = 0 and lower(nombre) = lower(prod.nombre);
        end if;
        descr := prod.nombre || coalesce(' ' || prod.talle,'') || coalesce(' ' || prod.color,'');
      else pid := null; end if;
    elsif coalesce(it->>'libre','') = 'true' and descr <> '' and descr <> 'Venta' then
      -- venta libre: queda como producto sugerido para armar el stock
      select * into prod from mi_caja.productos where local = s.local and activo and lower(nombre) = lower(descr) limit 1;
      if not found then
        insert into mi_caja.productos(local, nombre, precio, stock, sugerido) values (s.local, descr, pre, 0, true);
      end if;
    end if;
    insert into mi_caja.venta_items(venta_id, producto_id, descripcion, cantidad, precio, costo)
    values (vid, pid, descr, cant, pre, prod.costo);
  end loop;
  for pg in select * from jsonb_array_elements(coalesce(p_pagos,'[]'::jsonb)) loop
    if coalesce(nullif(pg->>'monto','')::numeric,0) > 0 then
      insert into mi_caja.venta_pagos(venta_id, medio, monto) values (vid, pg->>'medio', (pg->>'monto')::numeric);
    end if;
  end loop;
  return jsonb_build_object('ok',true,'id',vid,'total',tot,'caja',mi_caja._resumen_caja(c.id));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- Empleado: pide anular. Dueño: anula (devuelve el stock) o rechaza el pedido.
create or replace function public.mc_anular(p_token text, p_venta uuid, p_accion text default 'anular', p_motivo text default null) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; v mi_caja.ventas;
begin
  s := mi_caja._sesion(p_token);
  select * into v from mi_caja.ventas where id = p_venta and local = s.local;
  if not found then return jsonb_build_object('ok',false,'error','No se encontró la venta.'); end if;
  if v.estado = 'anulada' then return jsonb_build_object('ok',false,'error','Esa venta ya está anulada.'); end if;
  if s.rol = 'empleado' then
    update mi_caja.ventas set estado = 'anulacion_pedida', motivo_anulacion = nullif(trim(coalesce(p_motivo,'')),'') where id = v.id;
    return jsonb_build_object('ok',true,'pedida',true);
  end if;
  if p_accion = 'rechazar' then
    update mi_caja.ventas set estado = 'ok' where id = v.id;
    return jsonb_build_object('ok',true);
  end if;
  update mi_caja.ventas set estado = 'anulada', motivo_anulacion = coalesce(nullif(trim(coalesce(p_motivo,'')),''), motivo_anulacion) where id = v.id;
  update mi_caja.productos p set stock = p.stock + i.cantidad, actualizado = now()
    from mi_caja.venta_items i where i.venta_id = v.id and i.producto_id = p.id;
  return jsonb_build_object('ok',true);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_anulaciones(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  return jsonb_build_object('ok',true,'ventas', coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'fecha',v.fecha,'total',v.total,'vendedor',v.vendedor,'motivo',v.motivo_anulacion,
      'detalle',(select string_agg(i.descripcion, ', ') from mi_caja.venta_items i where i.venta_id=v.id)) order by v.fecha desc)
    from mi_caja.ventas v where v.local = s.local and v.estado = 'anulacion_pedida'), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- ---------- Mi negocio (solo dueño) ----------
create or replace function public.mc_reporte(p_token text, p_desde date, p_hasta date) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; d0 timestamptz; d1 timestamptz; dias integer; p0 timestamptz; r jsonb; prev numeric;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  d0 := (p_desde::timestamp) at time zone 'America/Argentina/Cordoba';
  d1 := ((p_hasta + 1)::timestamp) at time zone 'America/Argentina/Cordoba';
  dias := (p_hasta - p_desde) + 1;
  p0 := d0 - make_interval(days => dias);
  select coalesce(sum(total),0) into prev from mi_caja.ventas where local=s.local and estado<>'anulada' and fecha >= p0 and fecha < d0;
  with v as (select * from mi_caja.ventas where local=s.local and estado<>'anulada' and fecha >= d0 and fecha < d1),
  it as (select i.* from mi_caja.venta_items i join v on v.id=i.venta_id)
  select jsonb_build_object('ok',true,
    'total',(select coalesce(sum(total),0) from v),
    'cantidad',(select count(*) from v),
    'anterior',prev,
    'por_medio',coalesce((select jsonb_object_agg(medio,m) from (select p.medio, sum(p.monto) m from mi_caja.venta_pagos p join v on v.id=p.venta_id group by p.medio) x),'{}'::jsonb),
    'top',coalesce((select jsonb_agg(jsonb_build_object('nombre',descripcion,'cantidad',c,'total',t) order by c desc, t desc) from
        (select descripcion, sum(cantidad) c, sum(cantidad*precio) t from it group by descripcion order by sum(cantidad) desc, sum(cantidad*precio) desc limit 10) x),'[]'::jsonb),
    'ganancia',(select coalesce(sum(cantidad*(precio-costo)),0) from it where costo is not null),
    'con_costo',(select coalesce(sum(cantidad*precio),0) from it where costo is not null),
    'gastos',(select coalesce(sum(monto),0) from mi_caja.movimientos where local=s.local and tipo='gasto' and fecha>=d0 and fecha<d1),
    'por_dia',coalesce((select jsonb_agg(jsonb_build_object('dia',dia,'total',t) order by dia) from
        (select (fecha at time zone 'America/Argentina/Cordoba')::date dia, sum(total) t from v group by 1) x),'[]'::jsonb),
    'cierres',coalesce((select jsonb_agg(jsonb_build_object('fecha',cerrada_en,'por',cerrada_por,'diferencia',diferencia,'motivo',motivo) order by cerrada_en desc)
        from mi_caja.cajas where local=s.local and cerrada_en>=d0 and cerrada_en<d1),'[]'::jsonb)
  ) into r;
  return r;
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_exportar(p_token text, p_desde date, p_hasta date) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; d0 timestamptz; d1 timestamptz;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  d0 := (p_desde::timestamp) at time zone 'America/Argentina/Cordoba';
  d1 := ((p_hasta + 1)::timestamp) at time zone 'America/Argentina/Cordoba';
  return jsonb_build_object('ok',true,'filas', coalesce((select jsonb_agg(jsonb_build_object(
      'fecha', to_char(v.fecha at time zone 'America/Argentina/Cordoba','DD/MM/YYYY HH24:MI'),
      'vendedor', v.vendedor, 'detalle', (select string_agg(i.cantidad::text||' x '||i.descripcion, ' | ') from mi_caja.venta_items i where i.venta_id=v.id),
      'subtotal', v.subtotal, 'descuento', v.descuento, 'total', v.total, 'estado', v.estado,
      'medios', (select string_agg(p.medio||' '||p.monto, ' | ') from mi_caja.venta_pagos p where p.venta_id=v.id)) order by v.fecha)
    from mi_caja.ventas v where v.local=s.local and v.fecha>=d0 and v.fecha<d1), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_empleados(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  return jsonb_build_object('ok',true,'empleados', coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre,'puede_gastos',puede_gastos) order by nombre)
    from mi_caja.empleados where local=s.local and activo), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- p: {id?, nombre, pin?, puede_gastos, baja?}
create or replace function public.mc_empleado_guardar(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; eid uuid := nullif(p->>'id','')::uuid; pin text := trim(coalesce(p->>'pin',''));
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  if coalesce((p->>'baja')::boolean,false) then
    update mi_caja.empleados set activo = false where id = eid and local = s.local;
    delete from mi_caja.sesiones where empleado_id = eid;
    return jsonb_build_object('ok',true);
  end if;
  if coalesce(trim(p->>'nombre'),'') = '' then return jsonb_build_object('ok',false,'error','Poné el nombre del empleado.'); end if;
  if pin <> '' then
    if pin !~ '^[0-9]{4}$' then return jsonb_build_object('ok',false,'error','El PIN tiene que ser de 4 números.'); end if;
    if exists (select 1 from mi_caja.empleados where local=s.local and activo and id is distinct from eid and pin_hash = crypt(pin, pin_hash)) then
      return jsonb_build_object('ok',false,'error','Ese PIN ya lo usa otro empleado. Elegí otro.'); end if;
  end if;
  if eid is null then
    if pin = '' then return jsonb_build_object('ok',false,'error','Poné un PIN de 4 números.'); end if;
    insert into mi_caja.empleados(local,nombre,pin_hash,puede_gastos)
    values (s.local, trim(p->>'nombre'), crypt(pin, gen_salt('bf')), coalesce((p->>'puede_gastos')::boolean,false));
  else
    update mi_caja.empleados set nombre = trim(p->>'nombre'), puede_gastos = coalesce((p->>'puede_gastos')::boolean,false),
      pin_hash = case when pin <> '' then crypt(pin, gen_salt('bf')) else pin_hash end
     where id = eid and local = s.local;
  end if;
  return jsonb_build_object('ok',true);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_ingresos(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  return jsonb_build_object('ok',true,'ingresos', coalesce((select jsonb_agg(x order by x->>'fecha' desc) from (
      select jsonb_build_object('fecha',fecha,'quien',quien,'ok',ok,'dispositivo',dispositivo) x
        from mi_caja.ingresos where local=s.local order by fecha desc limit 40) q), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_config(p_token text, p jsonb) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  if p ? 'aviso_cierre' then update mi_caja.cuentas set aviso_cierre = (p->>'aviso_cierre')::boolean where local = s.local; end if;
  if coalesce(p->>'pass_nueva','') <> '' then
    if length(p->>'pass_nueva') < 6 then return jsonb_build_object('ok',false,'error','La contraseña tiene que tener al menos 6 caracteres.'); end if;
    if not exists (select 1 from mi_caja.cuentas where local=s.local and pass_hash = crypt(coalesce(p->>'pass_actual',''), pass_hash)) then
      return jsonb_build_object('ok',false,'error','La contraseña actual no es correcta.'); end if;
    update mi_caja.cuentas set pass_hash = crypt(p->>'pass_nueva', gen_salt('bf')) where local = s.local;
    delete from mi_caja.sesiones where local = s.local and token_hash <> mi_caja._hash(p_token);
  end if;
  return jsonb_build_object('ok',true);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_push_guardar(p_token text, p_endpoint text, p_p256dh text, p_auth text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones;
begin
  s := mi_caja._sesion(p_token); perform mi_caja._solo_dueno(s);
  insert into mi_caja.push_subs(endpoint, local, p256dh, auth) values (p_endpoint, s.local, p_p256dh, p_auth)
  on conflict (endpoint) do update set local = excluded.local, p256dh = excluded.p256dh, auth = excluded.auth;
  return jsonb_build_object('ok',true);
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- Para el aviso del cierre: lo usa /api/mi-caja-aviso una sola vez por caja cerrada
create or replace function public.mc_aviso_cierre(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; c mi_caja.cajas; cu mi_caja.cuentas; r jsonb;
begin
  s := mi_caja._sesion(p_token);
  select * into cu from mi_caja.cuentas where local = s.local;
  select * into c from mi_caja.cajas where local = s.local and cerrada_en is not null and not aviso_enviado
     and cerrada_en > now() - interval '10 minutes' order by cerrada_en desc limit 1;
  if c.id is null or not cu.aviso_cierre then return jsonb_build_object('ok',true,'enviar',false); end if;
  update mi_caja.cajas set aviso_enviado = true where id = c.id;
  r := mi_caja._resumen_caja(c.id);
  return jsonb_build_object('ok',true,'enviar',true,'resumen',r,
    'subs', coalesce((select jsonb_agg(jsonb_build_object('endpoint',endpoint,'p256dh',p256dh,'auth',auth)) from mi_caja.push_subs where local = s.local), '[]'::jsonb));
exception when others then return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

create or replace function public.mc_push_baja(p_endpoint text) returns void
language sql security definer set search_path = mi_caja as $$
  delete from mi_caja.push_subs where endpoint = p_endpoint;
$$;

-- Permisos: solo las funciones mc_* quedan abiertas a la app
do $$
declare f record;
begin
  for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'mi_caja' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
  end loop;
  for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'mc\_%' loop
    execute format('revoke all on function %s from public', f.sig);
    execute format('grant execute on function %s to anon, authenticated', f.sig);
  end loop;
end $$;

-- Mi Local muestra el botón de Mi Caja solo a los locales que tienen cuenta
create or replace function public.mc_habilitado(p_local integer) returns boolean
language sql stable security definer set search_path = mi_caja as $$
  select exists (select 1 from mi_caja.cuentas where local = p_local)
$$;
revoke all on function public.mc_habilitado(integer) from public;
grant execute on function public.mc_habilitado(integer) to anon, authenticated;

-- =====================================================================
-- v2 · Cada local activa Mi Caja solo desde Mi Local (sin código de la Feria)
-- Se valida la clave de Mi Local en el servidor y el dueño crea su propio
-- usuario y contraseña de Mi Caja, que la Feria no conoce.
-- =====================================================================
create or replace function public.mc_activar_milocal(p_local integer, p_clave text, p_usuario text, p_pass text, p_disp text default null)
returns jsonb language plpgsql security definer set search_path = mi_caja, public, extensions as $$
declare c mi_caja.cuentas; tok text; u text := lower(trim(coalesce(p_usuario,''))); cl text;
begin
  if mi_caja._bloqueado('ml:'||p_local) then return jsonb_build_object('ok',false,'error','Demasiados intentos. Probá de nuevo en 15 minutos.'); end if;
  select regexp_replace(trim(coalesce(l.clave::text,'')), '\.0$', '') into cl from public.locales l where l.local = p_local;
  if cl is null or cl = '' or cl <> regexp_replace(trim(coalesce(p_clave,'')), '\.0$', '') then
    insert into mi_caja.intentos(clave) values ('ml:'||p_local);
    return jsonb_build_object('ok',false,'error','No pudimos validar tu local. Salí y volvé a entrar a Mi Local.');
  end if;
  select * into c from mi_caja.cuentas where local = p_local;
  if found and c.activado then return jsonb_build_object('ok',false,'error','Mi Caja ya está activada para este local. Si no la activaste vos, avisale a la Feria.'); end if;
  if u !~ '^[a-z0-9._-]{3,30}$' then return jsonb_build_object('ok',false,'error','El usuario tiene que tener entre 3 y 30 letras o números, sin espacios.'); end if;
  if length(coalesce(p_pass,'')) < 6 then return jsonb_build_object('ok',false,'error','La contraseña tiene que tener al menos 6 caracteres.'); end if;
  if exists (select 1 from mi_caja.cuentas where usuario = u) then return jsonb_build_object('ok',false,'error','Ese usuario ya existe. Elegí otro.'); end if;
  insert into mi_caja.cuentas(local, usuario, pass_hash, activado)
  values (p_local, u, crypt(p_pass, gen_salt('bf')), true)
  on conflict (local) do update set usuario = excluded.usuario, pass_hash = excluded.pass_hash, activado = true, activacion_hash = null;
  tok := mi_caja._nuevo_token();
  insert into mi_caja.sesiones(token_hash, local, rol) values (mi_caja._hash(tok), p_local, 'dueno');
  insert into mi_caja.ingresos(local, quien, rol, ok, dispositivo) values (p_local, 'Dueño (activación)', 'dueno', true, left(p_disp,200));
  return jsonb_build_object('ok',true,'token',tok,'usuario',u);
end $$;
revoke all on function public.mc_activar_milocal(integer,text,text,text,text) from public;
grant execute on function public.mc_activar_milocal(integer,text,text,text,text) to anon, authenticated;

-- Ahora "habilitado" significa "ya activó su caja"
create or replace function public.mc_habilitado(p_local integer) returns boolean
language sql stable security definer set search_path = mi_caja as $$
  select exists (select 1 from mi_caja.cuentas where local = p_local and activado)
$$;

-- Solo para la Feria (desde el SQL): borra la cuenta de Mi Caja de un local y TODOS sus datos,
-- para que el dueño la vuelva a activar (por ejemplo si la activó otra persona).
create or replace function mi_caja.reiniciar_cuenta(p_local integer) returns text
language plpgsql set search_path = mi_caja as $$
begin
  delete from mi_caja.ventas where local = p_local;
  delete from mi_caja.movimientos where local = p_local;
  delete from mi_caja.cuentas where local = p_local;
  delete from mi_caja.ingresos where local = p_local;
  return 'Cuenta de Mi Caja del local ' || p_local || ' borrada';
end $$;
revoke all on function mi_caja.reiniciar_cuenta(integer) from public, anon, authenticated;

-- ================= v3: cargar mercadería con una foto =================
create table if not exists mi_caja.ia_uso (
  local  integer not null references mi_caja.cuentas(local) on delete cascade,
  dia    date not null,
  usos   integer not null default 0,
  primary key (local, dia)
);
alter table mi_caja.ia_uso enable row level security;
revoke all on mi_caja.ia_uso from public, anon, authenticated;

-- Lo llama el servidor antes de leer una foto: solo el dueño, con tope diario por local.
create or replace function public.mc_foto_permiso(p_token text) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; n integer; tope constant integer := 20;
        hoy date := (now() at time zone 'America/Argentina/Cordoba')::date;
begin
  s := mi_caja._sesion(p_token);
  perform mi_caja._solo_dueno(s);
  select usos into n from mi_caja.ia_uso where local = s.local and dia = hoy;
  if coalesce(n,0) >= tope then
    return jsonb_build_object('ok',false,'error','Ya leíste '||tope||' fotos hoy. Mañana podés seguir, o cargalo a mano.');
  end if;
  insert into mi_caja.ia_uso(local, dia, usos) values (s.local, hoy, 1)
  on conflict (local, dia) do update set usos = mi_caja.ia_uso.usos + 1;
  return jsonb_build_object('ok',true,'local',s.local,'quedan',tope - coalesce(n,0) - 1);
exception when others then
  if sqlerrm = 'SOLO_DUENO' then return jsonb_build_object('ok',false,'error','Solo el dueño puede cargar mercadería.'); end if;
  return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

-- Ingreso de mercadería: suma al stock si ya existe (mismo artículo, color y talle) o crea el producto.
-- p_items: [{nombre, rubro, color, talle, cantidad, precio, costo}]
create or replace function public.mc_ingreso(p_token text, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = mi_caja, extensions as $$
declare s mi_caja.sesiones; it jsonb; nom text; col text; tal text; cant numeric; pre numeric; cos numeric;
        pid uuid; sumados integer := 0; nuevos integer := 0; pares numeric := 0;
begin
  s := mi_caja._sesion(p_token);
  perform mi_caja._solo_dueno(s);
  if jsonb_array_length(coalesce(p_items,'[]'::jsonb)) = 0 then return jsonb_build_object('ok',false,'error','No hay nada para cargar.'); end if;
  for it in select * from jsonb_array_elements(p_items) loop
    nom := left(trim(coalesce(it->>'nombre','')),120);
    col := nullif(left(trim(coalesce(it->>'color','')),60),'');
    tal := nullif(left(trim(coalesce(it->>'talle','')),20),'');
    cant := coalesce(nullif(it->>'cantidad','')::numeric,0);
    pre := nullif(it->>'precio','')::numeric;
    cos := nullif(it->>'costo','')::numeric;
    if nom = '' or cant <= 0 then continue; end if;
    select id into pid from mi_caja.productos
     where local = s.local and activo and lower(nombre) = lower(nom)
       and lower(coalesce(color,'')) = lower(coalesce(col,'')) and lower(coalesce(talle,'')) = lower(coalesce(tal,''))
     limit 1;
    if found then
      update mi_caja.productos set stock = stock + cant,
        precio = case when coalesce(pre,0) > 0 then pre else precio end,
        costo = case when coalesce(cos,0) > 0 then cos else costo end,
        sugerido = false, actualizado = now()
       where id = pid;
      sumados := sumados + 1;
    else
      insert into mi_caja.productos(local, nombre, rubro, talle, color, precio, costo, stock)
      values (s.local, nom, nullif(left(trim(coalesce(it->>'rubro','')),60),''), tal, col, coalesce(pre,0), nullif(cos,0), cant);
      nuevos := nuevos + 1;
    end if;
    pares := pares + cant;
  end loop;
  return jsonb_build_object('ok',true,'sumados',sumados,'nuevos',nuevos,'unidades',pares);
exception when others then
  if sqlerrm = 'SOLO_DUENO' then return jsonb_build_object('ok',false,'error','Solo el dueño puede cargar mercadería.'); end if;
  return jsonb_build_object('ok',false,'error',sqlerrm);
end $$;

revoke all on function public.mc_foto_permiso(text) from public;
grant execute on function public.mc_foto_permiso(text) to anon, authenticated;
revoke all on function public.mc_ingreso(text, jsonb) from public;
grant execute on function public.mc_ingreso(text, jsonb) to anon, authenticated;
