-- ============================================================
--  PORTAL — precio obligatorio + contador de consultas por WhatsApp
--  Correr UNA sola vez en Supabase (SQL Editor). No borra nada.
-- ============================================================

-- 1) PRECIO OBLIGATORIO
--    Un producto activo no se puede guardar con precio 0 o vacío.
--    Los productos pausados o eliminados no se controlan, y ordenar
--    la tienda sigue funcionando aunque haya productos viejos sin precio.
create or replace function public.productos_precio_obligatorio()
returns trigger language plpgsql as $$
begin
  if upper(coalesce(new.estado, 'ACTIVO')) not in ('ELIMINADO', 'PAUSADO')
     and coalesce(new.precio, 0) <= 0 then
    raise exception 'Poné el precio del producto (es obligatorio).' using errcode = '23514';
  end if;
  return new;
end $$;

drop trigger if exists trg_productos_precio on public.productos;
create trigger trg_productos_precio
  before insert or update of precio, estado on public.productos
  for each row execute function public.productos_precio_obligatorio();


-- 2) CONSULTAS POR WHATSAPP
--    Cada vez que un cliente toca "Consultar" o "Comprar" se guarda una fila.
--    Nadie puede leer ni escribir la tabla directo: solo por estas funciones.
create table if not exists public.consultas (
  id          bigserial primary key,
  local       int not null,
  producto_id text,
  origen      text,                 -- portal | campania | tienda | carrito
  fecha       timestamptz not null default now()
);
create index if not exists ix_consultas_local_fecha on public.consultas(local, fecha desc);
create index if not exists ix_consultas_fecha       on public.consultas(fecha desc);
alter table public.consultas enable row level security;

create or replace function public.registrar_consulta(p_local int, p_producto text default null, p_origen text default null)
returns void language sql security definer set search_path = public as $$
  insert into consultas(local, producto_id, origen)
  select p_local, left(p_producto, 80), left(p_origen, 20)
  where p_local is not null and p_local > 0;
$$;

-- Para Mi Local: cuántas consultas tuvo el local
create or replace function public.consultas_local(p_local int)
returns table(total_30d bigint, total_7d bigint, total bigint)
language sql stable security definer set search_path = public as $$
  select count(*) filter (where fecha > now() - interval '30 days'),
         count(*) filter (where fecha > now() - interval '7 days'),
         count(*)
  from consultas where local = p_local;
$$;

-- Para el portal: los productos más consultados
create or replace function public.consultas_top(p_dias int default 30)
returns table(producto_id text, n bigint)
language sql stable security definer set search_path = public as $$
  select producto_id, count(*) from consultas
  where producto_id is not null
    and fecha > now() - make_interval(days => least(greatest(coalesce(p_dias, 30), 1), 365))
  group by producto_id
  order by 2 desc
  limit 200;
$$;

grant execute on function public.registrar_consulta(int, text, text) to anon, authenticated;
grant execute on function public.consultas_local(int)               to anon, authenticated;
grant execute on function public.consultas_top(int)                 to anon, authenticated;

notify pgrst, 'reload schema';
