-- Publicaciones de la página de LinkedIn de ObrasDeTeatro®.
--
-- Cada lunes por la mañana la web prepara un lote de 2 borradores con
-- contenido real de la plataforma (convocatorias abiertas, noticias de la
-- semana, fichas y ciudades del directorio de espacios, cartelera) y avisa
-- por correo. Administración los revisa en /admin/linkedin: edita texto,
-- imagen y fecha, y los aprueba o descarta. El día previsto, un cron publica
-- solo lo aprobado llamando al escenario «LinkedIn · Publicar en la página
-- ObrasDeTeatro®» de Make, y guarda el enlace de la publicación o el error.
--
-- Estados:
--   pendiente   borrador preparado, sin revisar
--   aprobada    con visto bueno: se publica el día de fecha_prevista
--   publicando  el cron la está publicando (evita publicarla dos veces)
--   publicada   ya está en LinkedIn (publicacion_url, si Make la devuelve)
--   descartada  no se publica
--   error       Make no la pudo publicar o no lo confirmó (ver «error»)
--
-- La lee administración con su sesión (Master Control y /admin/linkedin).
-- Solo escribe el servidor con la clave de servicio, tras comprobar el rol:
-- sin políticas de escritura para authenticated.

create table public.linkedin_publicaciones (
  id uuid primary key default gen_random_uuid(),
  -- Lunes del lote (hora canaria). Lotes manuales: el lunes de esa semana.
  lote date not null,
  tipo text not null check (tipo in ('convocatoria', 'noticias', 'espacio', 'ciudad', 'cartelera')),
  -- Qué se publica, para no repetir temas recientes: «convocatoria:<id>»,
  -- «espacio:<slug>», «ciudad:es/<municipio>», «noticias:<lote>»…
  tema text not null check (char_length(tema) between 3 and 200),
  -- Nombre corto para el panel (no se publica).
  titulo text not null check (char_length(titulo) between 1 and 200),
  texto text not null check (char_length(btrim(texto)) between 1 and 3000),
  imagen_url text check (imagen_url is null or imagen_url ~ '^https://[^[:space:]]+$'),
  texto_alternativo text check (texto_alternativo is null or char_length(texto_alternativo) <= 300),
  enlace_url text not null check (enlace_url ~ '^https://[^[:space:]]+$'),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobada', 'publicando', 'publicada', 'descartada', 'error')),
  -- Día de publicación (hora canaria). El cron publica cada mañana lo aprobado
  -- cuya fecha ya ha llegado.
  fecha_prevista date not null,
  aprobada_por uuid references public.profiles (id) on delete set null,
  aprobada_at timestamptz,
  publicada_at timestamptz,
  publicacion_url text check (publicacion_url is null or publicacion_url ~ '^https://[^[:space:]]+$'),
  make_ejecucion text,
  error text,
  intentos integer not null default 0 check (intentos >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lote, tema)
);

comment on table public.linkedin_publicaciones is
  'Borradores y publicaciones de la página de LinkedIn: lote semanal, revisión de administración y publicación por Make. Solo escribe el servidor.';

create index linkedin_publicaciones_estado_fecha on public.linkedin_publicaciones (estado, fecha_prevista);
create index linkedin_publicaciones_tema on public.linkedin_publicaciones (tema, created_at);

create function public.linkedin_publicaciones_updated_at() returns trigger
language plpgsql set search_path = 'public' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_linkedin_publicaciones_updated_at
  before update on public.linkedin_publicaciones
  for each row execute function public.linkedin_publicaciones_updated_at();

alter table public.linkedin_publicaciones enable row level security;
revoke all on public.linkedin_publicaciones from public, anon, authenticated;
grant select on public.linkedin_publicaciones to authenticated;

create policy "Administración lee las publicaciones de LinkedIn" on public.linkedin_publicaciones
  for select to authenticated
  using (public.es_admin());
