-- Fuentes y radar: las fuentes que revisa el agente (Muse) para encontrar
-- convocatorias, castings, festivales y noticias en los 20 países del ámbito.
--
-- Tabla nueva e independiente de noticias_fuentes: aquella alimenta la
-- importación automática de noticias y no se toca. Solo administración y el
-- servidor (clave de servicio); nada público. No borra ni modifica datos.

create table if not exists public.radar_fuentes (
  id                uuid primary key default gen_random_uuid(),
  nombre            text not null check (length(btrim(nombre)) between 1 and 160),
  tipo              text not null check (tipo in ('convocatoria', 'casting', 'festival', 'noticia', 'mixta')),
  pais_code         text not null check (pais_code ~ '^[A-Z]{2}$'),
  ciudad            text check (ciudad is null or length(ciudad) <= 100),
  url_oficial       text not null check (length(url_oficial) <= 2000 and url_oficial ~* '^https://'),
  url_revision      text check (url_revision is null or (length(url_revision) <= 2000 and url_revision ~* '^https://')),
  canal_contacto    text check (canal_contacto is null or length(canal_contacto) <= 60),
  contacto_publico  text check (contacto_publico is null or length(contacto_publico) <= 320),
  permiso           text not null default 'sin_confirmar'
                      check (permiso in ('sin_confirmar', 'permitido', 'colaborador', 'solo_radar', 'no_contactar')),
  frecuencia_dias   integer not null check (frecuencia_dias between 1 and 365),
  prioridad         text not null default 'media' check (prioridad in ('alta', 'media', 'baja')),
  activa            boolean not null default true,
  notas             text check (notas is null or length(notas) <= 4000),
  ultima_revision   date,
  proxima_revision  date not null default current_date,
  ultimo_resultado  text check (ultimo_resultado is null or ultimo_resultado in ('sin_novedades', 'novedades', 'error', 'no_accesible')),
  ultimo_resumen    text check (ultimo_resumen is null or length(ultimo_resumen) <= 1000),
  -- Clave para detectar duplicadas: la URL sin esquema, sin «www.» y sin barra final.
  url_clave         text generated always as (
                      lower(regexp_replace(regexp_replace(btrim(url_oficial), '^https?://(www\.)?', '', 'i'), '/+$', ''))
                    ) stored,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create unique index if not exists radar_fuentes_tipo_url_unica on public.radar_fuentes (tipo, url_clave);
create index if not exists radar_fuentes_proxima_idx on public.radar_fuentes (activa, proxima_revision);

create or replace function public.radar_fuentes_updated_at()
returns trigger
language plpgsql
set search_path = 'public'
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists radar_fuentes_updated_at on public.radar_fuentes;
create trigger radar_fuentes_updated_at
  before update on public.radar_fuentes
  for each row execute function public.radar_fuentes_updated_at();

alter table public.radar_fuentes enable row level security;
revoke all on public.radar_fuentes from public, anon, authenticated;
grant select, insert, update, delete on public.radar_fuentes to service_role;

do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name)
    values ('20261226190000', 'radar_fuentes')
    on conflict (version) do nothing;
  end if;
end;
$$;
