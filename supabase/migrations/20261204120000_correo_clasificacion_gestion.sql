-- Correo entrante: clasificación más fiable y gestión en bloque.
--
-- 1. correos_entrantes.senales: por qué se clasificó así (cabecera
--    List-Unsubscribe, dominio de un servicio, remitente marcado a mano…).
--    Se muestra en el detalle del correo.
-- 2. correos_entrantes.categoria_manual: administración cambió la categoría
--    a mano; las reclasificaciones automáticas no la tocan.
-- 3. correo_remitentes: remitentes que administración marca desde el panel
--    como «servicio» (o «persona»), por dirección exacta o por dominio. Los
--    correos siguientes de ese remitente se clasifican solos.
-- 4. Administración puede borrar copias del panel (nunca el original en
--    hola@ ni en Gmail: aquí solo se guarda una copia).

-- 1 y 2. Columnas nuevas.
alter table public.correos_entrantes
  add column senales text[] not null default '{}',
  add column categoria_manual boolean not null default false;

comment on column public.correos_entrantes.senales is
  'Señales que decidieron la categoría (list-unsubscribe, dominio-servicio, regla:x.com…). Vacío: ninguna señal de envío automático.';
comment on column public.correos_entrantes.categoria_manual is
  'true si administración cambió la categoría a mano: las reclasificaciones automáticas no la tocan.';

grant update (categoria_manual, senales) on public.correos_entrantes to authenticated;

-- 4. Borrar copias del panel.
grant delete on public.correos_entrantes to authenticated;

drop policy if exists "Administración borra el correo entrante" on public.correos_entrantes;
create policy "Administración borra el correo entrante"
  on public.correos_entrantes for delete
  to authenticated
  using (public.es_admin());

-- 3. Remitentes marcados a mano.
create table public.correo_remitentes (
  id uuid primary key default gen_random_uuid(),
  -- Dirección exacta («avisos@x.com») o dominio («x.com», con sus subdominios), en minúsculas.
  patron text not null unique
    check (patron = lower(patron) and length(patron) between 3 and 320 and patron !~ '[[:space:]]' and patron !~ '^@'),
  categoria text not null default 'servicio' check (categoria in ('persona', 'servicio')),
  creado_por uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

comment on table public.correo_remitentes is
  'Remitentes marcados a mano en /admin/correo como servicio o persona (dirección o dominio). El webhook los consulta al clasificar. Solo admin.';

alter table public.correo_remitentes enable row level security;
revoke all on public.correo_remitentes from public, anon, authenticated;
grant select, insert, delete on public.correo_remitentes to authenticated;
grant select, insert, update, delete on public.correo_remitentes to service_role;

create policy "Administración lee los remitentes marcados" on public.correo_remitentes
  for select to authenticated using (public.es_admin());
create policy "Administración marca remitentes" on public.correo_remitentes
  for insert to authenticated with check (public.es_admin());
create policy "Administración desmarca remitentes" on public.correo_remitentes
  for delete to authenticated using (public.es_admin());
