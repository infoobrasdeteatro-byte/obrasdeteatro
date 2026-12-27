-- Redes sociales de ObrasDeTeatro® (Instagram, Facebook, Threads y WhatsApp).
--
-- Cola de borradores que se revisan en /admin/redes. Los prepara
-- administración o Muse (la herramienta del agente solo crea borradores:
-- nunca publica). Nada sale sin la aprobación expresa de esa pieza concreta:
--
--   Instagram y Facebook: «Aprobar y publicar» lanza una sola vez el escenario
--     de Make «Redes · Publicar en Instagram y Facebook ObrasDeTeatro®» y guarda
--     el enlace final o el error. No hay reintentos ni programación.
--   Threads y WhatsApp: manuales. Al aprobar quedan «listas para publicar»;
--     se copian, se publican a mano y se marcan como publicadas.
--
-- Estados:
--   pendiente   borrador sin revisar
--   aprobada    (solo Threads y WhatsApp) lista para publicar a mano
--   publicando  Make la está publicando (evita publicarla dos veces)
--   publicada   ya está en la red (publicacion_url si se conoce)
--   descartada  no se publica
--   error       Make no la publicó o no lo confirmó (ver «error»)
--
-- Lee administración con su sesión; solo escribe el servidor con la clave de
-- servicio tras comprobar el rol.

create table public.redes_publicaciones (
  id uuid primary key default gen_random_uuid(),
  red text not null check (red in ('instagram', 'facebook', 'threads', 'whatsapp')),
  formato text not null check (formato in ('imagen', 'reel', 'texto')),
  -- Nombre corto para el panel (no se publica).
  titulo text not null check (char_length(btrim(titulo)) between 1 and 200),
  texto text not null check (char_length(btrim(texto)) between 1 and 5000),
  imagen_url text check (imagen_url is null or imagen_url ~ '^https://[^[:space:]]+$'),
  video_url text check (video_url is null or video_url ~ '^https://[^[:space:]]+$'),
  texto_alternativo text check (texto_alternativo is null or char_length(texto_alternativo) <= 300),
  -- Página de la web a la que se refiere (referencia; en Instagram no es clicable).
  enlace_url text check (enlace_url is null or enlace_url ~ '^https://[^[:space:]]+$'),
  origen text not null default 'panel' check (origen in ('panel', 'agente')),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobada', 'publicando', 'publicada', 'descartada', 'error')),
  aprobada_por uuid references public.profiles (id) on delete set null,
  aprobada_at timestamptz,
  publicada_at timestamptz,
  publicacion_url text check (publicacion_url is null or publicacion_url ~ '^https://[^[:space:]]+$'),
  make_ejecucion text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint redes_formato_de_la_red check (
    (red in ('instagram', 'facebook') and formato in ('imagen', 'reel'))
    or (red in ('threads', 'whatsapp') and formato in ('texto', 'imagen'))
  ),
  constraint redes_medio_del_formato check (
    (formato = 'imagen' and imagen_url is not null)
    or (formato = 'reel' and video_url is not null)
    or formato = 'texto'
  ),
  constraint redes_aprobada_solo_manual check (estado <> 'aprobada' or red in ('threads', 'whatsapp'))
);

comment on table public.redes_publicaciones is
  'Borradores y publicaciones de Instagram, Facebook, Threads y WhatsApp: revisión en /admin/redes, publicación por Make (IG/FB) o manual. Solo escribe el servidor.';

create index redes_publicaciones_estado on public.redes_publicaciones (estado, created_at desc);

create function public.redes_publicaciones_updated_at() returns trigger
language plpgsql set search_path = 'public' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_redes_publicaciones_updated_at
  before update on public.redes_publicaciones
  for each row execute function public.redes_publicaciones_updated_at();

alter table public.redes_publicaciones enable row level security;
revoke all on public.redes_publicaciones from public, anon, authenticated;
grant select on public.redes_publicaciones to authenticated;

create policy "Administración lee las publicaciones de redes" on public.redes_publicaciones
  for select to authenticated
  using (public.es_admin());
