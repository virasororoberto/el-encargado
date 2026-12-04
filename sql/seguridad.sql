-- ============================================================
--  MÓDULO SEGURIDAD / PERSONAL — "Feria al día"
--  Correr UNA sola vez en Supabase (SQL Editor).
--  No toca ninguna tabla existente. RLS queda deshabilitado
--  (igual que el resto del sistema).
-- ============================================================

-- 1) EMPLEADOS (seguridad, limpieza, etc.) -------------------
create table if not exists seg_empleados (
  id         text primary key default gen_random_uuid()::text,
  usuario    text unique,              -- con lo que inicia sesión (ej: "seguridad1")
  nombre     text,                     -- nombre que se muestra
  rol        text default 'seguridad', -- seguridad | limpieza | otro
  clave      text,                     -- clave/PIN de ingreso
  whatsapp   text,
  activo     boolean default true,
  creado     timestamptz default now()
);

-- 2) TAREAS (plantillas fijas + tareas puntuales) ------------
create table if not exists seg_tareas (
  id            text primary key default gen_random_uuid()::text,
  rol           text default 'seguridad',  -- a qué rol aplica la tarea fija
  empleado_id   text,                      -- opcional: tarea puntual para 1 empleado
  titulo        text,
  descripcion   text,
  tipo          text default 'tarea',      -- tarea | apertura | cierre | auditoria
  hora          text,                      -- referencia: '10:00', 'Apertura', libre
  orden         int default 0,
  requiere_foto boolean default true,
  dias          text default 'todos',      -- 'todos' o CSV: 'L,M,X,J,V,S,D'
  fija          boolean default true,      -- true = se repite; false = puntual
  fecha         date,                       -- sólo puntual: día en que aparece
  activa        boolean default true,
  creado        timestamptz default now()
);

-- 3) REGISTRO (ejecución de tareas del checklist) -----------
create table if not exists seg_registro (
  id          text primary key default gen_random_uuid()::text,
  fecha       date default (now() at time zone 'America/Argentina/Cordoba')::date,
  empleado_id text,
  tarea_id    text,
  titulo      text,
  tipo        text default 'tarea',        -- tarea | auditoria | apertura | cierre
  estado      text default 'hecho',        -- hecho | no_realizado
  hora        timestamptz default now(),
  foto        text,                        -- URL pública (Storage)
  nota        text
);

-- 4) RONDAS por local (apertura / cierre / auditoría rubros) -
create table if not exists seg_rondas (
  id          text primary key default gen_random_uuid()::text,
  fecha       date default (now() at time zone 'America/Argentina/Cordoba')::date,
  local       int,
  tipo        text,                        -- apertura | cierre | auditoria
  estado      text,                        -- apertura/cierre: a_horario|tarde|temprano|cerrado|no_abrio
                                            -- auditoria: ok | observacion
  hora        timestamptz default now(),
  empleado_id text,
  foto        text,
  nota        text
);

-- Índices útiles para los informes
create index if not exists ix_seg_reg_fecha   on seg_registro(fecha);
create index if not exists ix_seg_reg_emp     on seg_registro(empleado_id);
create index if not exists ix_seg_rondas_fecha on seg_rondas(fecha);
create index if not exists ix_seg_rondas_local on seg_rondas(local);
create index if not exists ix_seg_tareas_rol   on seg_tareas(rol);

-- ============================================================
--  EMPLEADO DE PRUEBA (podés cambiar usuario/clave/nombre)
-- ============================================================
insert into seg_empleados (usuario, nombre, rol, clave, activo)
values ('seguridad1', 'Seguridad', 'seguridad', '1234', true)
on conflict (usuario) do nothing;

-- ============================================================
--  TAREAS FIJAS DE EJEMPLO (editables/borrables desde el panel)
-- ============================================================
insert into seg_tareas (rol, titulo, descripcion, tipo, hora, orden, requiere_foto, dias, fija) values
 ('seguridad','Ronda de apertura','Marcá qué locales abrieron y a qué hora.','apertura','10:00',1,false,'todos',true),
 ('seguridad','Control de limpieza general','Revisá pasillos, baños y áreas comunes. Sacá una foto.','tarea','10:30',2,true,'todos',true),
 ('seguridad','Auditoría de rubros','Pasá por los locales y verificá que vendan lo de su rubro.','auditoria','16:00',3,true,'todos',true),
 ('seguridad','Ronda de cierre','Marcá qué locales cerraron y a qué hora.','cierre','21:00',4,false,'todos',true);
