-- Muse, agente de equipo en el Master Control.
--
-- El agente entra por /api/agente/mcp con una llave; puede leer y proponer,
-- y nada con efecto se ejecuta sin que administración lo apruebe.
--
-- · Ninguna de estas tablas es accesible desde el cliente: sin permisos para
--   anon ni authenticated y con RLS sin políticas. Solo el servidor, con la
--   clave de servicio, y solo tras validar la llave (agente) o el rol admin
--   (Master Control).
-- · Las tareas del agente siguen en tareas_admin (asignado_tipo = 'agente').

-- 1. Llaves. Nunca la llave en claro: solo su SHA-256.
create table if not exists public.agente_llaves (
  id             uuid primary key default gen_random_uuid(),
  nombre         text not null check (length(btrim(nombre)) between 1 and 80),
  prefijo        text not null check (length(prefijo) between 6 and 24),
  hash           text not null unique check (hash ~ '^[0-9a-f]{64}$'),
  creada_at      timestamptz not null default now(),
  caduca_at      timestamptz not null default (now() + interval '90 days'),
  revocada_at    timestamptz,
  ultimo_uso_at  timestamptz
);

-- 2. Propuestas: lo que el agente quiere hacer y qué decidió administración.
create table if not exists public.agente_propuestas (
  id            uuid primary key default gen_random_uuid(),
  seccion       text not null check (length(seccion) between 1 and 60),
  tipo_accion   text not null check (tipo_accion ~ '^[a-z_]{3,60}$'),
  resumen       text not null check (length(resumen) between 1 and 500),
  motivo        text not null check (length(btrim(motivo)) between 1 and 2000),
  payload       jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  estado        text not null default 'pendiente'
                  check (estado in ('pendiente', 'aprobada', 'rechazada', 'ejecutada', 'fallida')),
  nota_renee    text check (nota_renee is null or length(nota_renee) <= 2000),
  creada_at     timestamptz not null default now(),
  resuelta_por  uuid references public.profiles (id) on delete set null,
  resuelta_at   timestamptz,
  resultado     text check (resultado is null or length(resultado) <= 8000),
  -- Un rechazo siempre lleva nota.
  constraint agente_propuestas_rechazo_con_nota
    check (estado <> 'rechazada' or length(btrim(coalesce(nota_renee, ''))) > 0)
);
create index if not exists agente_propuestas_estado_idx on public.agente_propuestas (estado, creada_at desc);

-- 3. Candidatos de captación.
create table if not exists public.agente_candidatos (
  id                    uuid primary key default gen_random_uuid(),
  nombre                text not null check (length(btrim(nombre)) between 1 and 160),
  programa              text not null check (programa in ('embajador', 'fundador', 'escuela', 'asociacion', 'suscriptor', 'otro')),
  canal                 text check (canal is null or length(canal) <= 60),
  contacto              text check (contacto is null or length(contacto) <= 320),
  fuente_url            text check (fuente_url is null or (length(fuente_url) <= 1000 and fuente_url ~* '^https?://')),
  frase_reconocimiento  text check (frase_reconocimiento is null or length(frase_reconocimiento) <= 1000),
  estado                text not null default 'propuesto' check (estado in
    ('propuesto', 'aprobado', 'preinvitacion_enviada', 'respondio', 'invitacion_enviada', 'aceptado', 'descartado')),
  colegas_traidos       integer not null default 0 check (colegas_traidos >= 0),
  proximo_recordatorio  date,
  notas                 text check (notas is null or length(notas) <= 4000),
  -- Cada cambio, con su fecha: [{"campo":"estado","valor":"respondio","at":…}].
  historial             jsonb not null default '[]'::jsonb check (jsonb_typeof(historial) = 'array'),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index if not exists agente_candidatos_estado_idx on public.agente_candidatos (estado, updated_at desc);

create or replace function public.agente_candidatos_historial()
returns trigger
language plpgsql
set search_path = 'public'
as $$
declare
  v_antes jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_nuevo jsonb := to_jsonb(new);
  v_campo text;
begin
  new.updated_at := now();
  new.historial := case when tg_op = 'UPDATE' then old.historial else '[]'::jsonb end;
  foreach v_campo in array array['nombre','programa','canal','contacto','fuente_url','frase_reconocimiento',
                                 'estado','colegas_traidos','proximo_recordatorio','notas'] loop
    if (tg_op = 'INSERT' and v_campo = 'estado')
       or (tg_op = 'UPDATE' and (v_antes -> v_campo) is distinct from (v_nuevo -> v_campo)) then
      new.historial := new.historial || jsonb_build_array(jsonb_build_object(
        'campo', v_campo,
        'valor', case when v_campo = 'estado' then v_nuevo -> v_campo else 'null'::jsonb end,
        'at', now()));
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists agente_candidatos_historial on public.agente_candidatos;
create trigger agente_candidatos_historial
  before insert or update on public.agente_candidatos
  for each row execute function public.agente_candidatos_historial();

-- 4. Registro de cada llamada del agente (también sirve para el límite por minuto).
create table if not exists public.agente_registro (
  id           bigint generated always as identity primary key,
  llave_id     uuid references public.agente_llaves (id) on delete set null,
  herramienta  text not null check (length(herramienta) <= 120),
  parametros   text check (parametros is null or length(parametros) <= 2000),
  resultado    text not null check (length(resultado) <= 500),
  ip           text check (ip is null or length(ip) <= 64),
  at           timestamptz not null default now()
);
create index if not exists agente_registro_llave_idx on public.agente_registro (llave_id, at desc);
create index if not exists agente_registro_at_idx on public.agente_registro (at desc);

-- 5. Copia de los correos enviados desde el Master Control.
create table if not exists public.correos_enviados (
  id                  uuid primary key default gen_random_uuid(),
  resend_email_id     text,
  propuesta_id        uuid unique references public.agente_propuestas (id) on delete set null,
  en_respuesta_a      uuid references public.correos_entrantes (id) on delete set null,
  remitente           text not null check (length(remitente) <= 320),
  destinatario        text not null check (length(destinatario) <= 320),
  asunto              text not null check (length(asunto) <= 500),
  texto               text not null,
  in_reply_to         text,
  enviado_por         uuid references public.profiles (id) on delete set null,
  enviado_at          timestamptz not null default now()
);
create index if not exists correos_enviados_fecha_idx on public.correos_enviados (enviado_at desc);

-- 6. Permisos: nada desde el cliente.
alter table public.agente_llaves     enable row level security;
alter table public.agente_propuestas enable row level security;
alter table public.agente_candidatos enable row level security;
alter table public.agente_registro   enable row level security;
alter table public.correos_enviados  enable row level security;

revoke all on public.agente_llaves, public.agente_propuestas, public.agente_candidatos,
  public.agente_registro, public.correos_enviados from public, anon, authenticated;
grant select, insert, update, delete on public.agente_llaves, public.agente_propuestas, public.agente_candidatos,
  public.agente_registro, public.correos_enviados to service_role;

-- 7. Registro de la migración (el editor SQL no lo hace solo).
do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name)
    values ('20261221120000', 'agente_equipo')
    on conflict (version) do nothing;
  end if;
end;
$$;
