-- Convocatorias y castings, fase 1.
--
-- 1. Tipo «casting» en convocatorias (llega desde Make). Nunca se publica
--    solo: calls_sync_estado() es la de 20261007090000 sin más cambio que
--    excluir los castings de la autopublicación de BDNS (marcado [casting]).
-- 2. convocatorias_descartes: lo que la web rechaza al importar (duplicada,
--    vencida, inválida) y lo que el modelo de Make descarta, con su motivo.
--    Se borra a los 90 días (pg_cron). Solo lo escribe el servidor; lo lee
--    moderación.
-- 3. Castings gratis: cualquier cuenta puede crear castings y el plan
--    gratuito tiene 1 al mes, siempre con revisión manual. El mes se cuenta
--    en castings_publicaciones (primera publicación), igual que el cupo de
--    convocatorias (20260918143309): cerrar, borrar o reeditar no libera
--    plaza. Los planes de pago no cambian: Premium 3 y Destacado 10 castings
--    activos a la vez, Empresas sin límite, y se siguen publicando solos si
--    pasan el filtro.

-- 1. Tipo «casting» ------------------------------------------------------------

alter table public.calls drop constraint calls_category_check;
alter table public.calls
  add constraint calls_category_check check (category in ('festival', 'premio', 'residencia', 'beca', 'ayuda', 'casting'));

create or replace function public.calls_sync_estado()
returns trigger
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_regla_motivo text;
  -- [bdns] Solo se decide al insertar.
  v_autopublicar boolean := false;
begin
  -- [redaccion] Quién puede usar el origen y qué datos necesita.
  if new.origen = 'redaccion' then
    if new.profile_id is distinct from public.perfil_redaccion_id() then
      raise exception 'Solo el perfil de la Redacción puede tener convocatorias de origen redaccion.'
        using errcode = '42501';
    end if;

    if tg_op = 'INSERT' then
      new.estado := 'pendiente_revision';
      -- [bdns] Las de la Base de Datos Nacional de Subvenciones (España) se
      -- publican solas si pasan todas las comprobaciones de abajo y ninguna
      -- regla de moderación las señala. El resto, a revisión.
      -- [casting] Un casting nunca se publica solo, venga del lote que venga.
      v_autopublicar := coalesce(new.lote, '') like 'BDNS-%' and new.pais_code = 'ES'
        and new.category is distinct from 'casting';
    end if;

    if nullif(btrim(coalesce(new.url_bases, '')), '') is null then
      raise exception 'Una convocatoria de la Redacción necesita la URL de las bases (url_bases).';
    end if;
    if nullif(btrim(coalesce(new.entidad_convocante, '')), '') is null then
      raise exception 'Una convocatoria de la Redacción necesita la entidad convocante.';
    end if;
    if new.pais_code is null then
      raise exception 'Una convocatoria de la Redacción necesita el país (pais_code).';
    end if;
    if new.deadline is null then
      raise exception 'Una convocatoria de la Redacción necesita fecha límite.';
    end if;
    if new.deadline <= now()
       and (
         tg_op = 'INSERT'
         or new.deadline is distinct from old.deadline
         or (new.estado = 'publicado' and old.estado is distinct from 'publicado')
       )
    then
      raise exception 'La fecha límite de una convocatoria de la Redacción debe ser futura.';
    end if;
  end if;

  -- [todas] Campos derivados.
  new.url_bases_normalizada := case
    when new.url_bases is null then null
    else regexp_replace(public.noticias_normalizar_url(new.url_bases), '^https?://(www\.)?', '', 'i')
  end;

  if nullif(btrim(coalesce(new.ciudad, '')), '') is not null or new.pais_code is not null then
    new.location := nullif(concat_ws(', ', nullif(btrim(new.ciudad), ''), public.pais_nombre(new.pais_code)), '');
  end if;

  if tg_op = 'UPDATE'
     and old.estado = 'publicado'
     and new.estado = 'publicado'
     and (
       new.title is distinct from old.title
       or new.description is distinct from old.description
     )
  then
    new.estado := 'pendiente_revision';
  end if;

  if new.estado in ('publicado', 'rechazado') then
    if not public.es_moderador() then
      new.estado := 'pendiente_revision';
    end if;
  end if;

  if new.estado = 'pendiente_revision' then
    select motivo into v_regla_motivo
    from public.moderacion_reglas
    where activo = true
      and (
        (tipo = 'palabra' and (
          new.title ilike '%' || patron || '%'
          or new.description ilike '%' || patron || '%'
        ))
        or
        (tipo = 'regex' and (
          new.title ~* patron
          or new.description ~* patron
        ))
      )
    limit 1;

    new.motivo_filtro := v_regla_motivo;

    -- [bdns] Autopublicación: llega aquí ya validada (bases, entidad, país y
    -- fecha futura) y solo si el filtro no la ha señalado. Si lo ha hecho, se
    -- queda en revisión con su motivo, como cualquier otra.
    if v_autopublicar and v_regla_motivo is null then
      new.estado := 'publicado';
    end if;
  end if;

  if new.estado = 'publicado'
     and (tg_op = 'INSERT' or old.estado is distinct from 'publicado')
     -- [cupo fijo] Solo la primera publicación consume cupo.
     and not exists (select 1 from public.calls_publicaciones where call_id = new.id)
  then
    -- [redaccion] La Redacción no tiene cupo mensual.
    if new.origen <> 'redaccion'
       and public.cupo_mensual_convocatorias_agotado(new.profile_id)
    then
      raise exception
        'El plan Gratuito permite 3 convocatorias publicadas por mes natural, y este perfil ya las ha agotado. Puede publicarse el mes que viene, o con un plan superior.';
    end if;

    -- [cupo fijo] Se sella aquí, antes de cualquier otra salida, para que
    -- cuente aunque la convocatoria se cierre, se borre o se reedite después.
    insert into public.calls_publicaciones (call_id, profile_id, publicada_at)
    values (new.id, new.profile_id, now())
    on conflict (call_id) do nothing;
  end if;

  if coalesce(new.is_featured, false)
     and not public.plan_destacado_o_superior(new.profile_id)
  then
    raise exception
      'Destacar una convocatoria requiere plan Destacado o Empresa.';
  end if;

  if new.estado = 'pendiente_revision'
     and (tg_op = 'INSERT' or old.estado is distinct from 'pendiente_revision')
  then
    new.moderacion_entrada_at := now();
  end if;

  if new.estado = 'publicado' and new.fecha_publicacion is null then
    new.fecha_publicacion := now();
  end if;

  if new.estado = 'publicado' then
    new.motivo_filtro := null;
  end if;

  new.is_published := (new.estado = 'publicado');
  return new;
end;
$$;

-- 2. Descartes de la importación ---------------------------------------------

create table public.convocatorias_descartes (
  id bigint generated always as identity primary key,
  lote text not null,
  fuente text not null,
  quien text not null check (quien in ('web', 'make')),
  titulo text,
  url text,
  motivo text not null check (motivo in (
    -- La web, al importar.
    'duplicada', 'vencida', 'invalida',
    -- El modelo de Make, al leer los artículos.
    'no_es_convocatoria', 'no_escenica', 'sin_fecha_limite', 'cerrada', 'fuera_de_ambito',
    'resultado_o_noticia', 'curso_o_empleo', 'duplicada_en_lote', 'otro'
  )),
  detalle text,
  created_at timestamptz not null default now()
);

comment on table public.convocatorias_descartes is
  'Artículos y convocatorias que no llegan a publicarse: rechazados por la web al importar o descartados por el modelo de Make, con su motivo. Se borran a los 90 días.';

create index convocatorias_descartes_fecha on public.convocatorias_descartes (created_at);
create index convocatorias_descartes_fuente_motivo on public.convocatorias_descartes (fuente, motivo, created_at);

alter table public.convocatorias_descartes enable row level security;
revoke all on public.convocatorias_descartes from public, anon, authenticated;
grant select on public.convocatorias_descartes to authenticated;

create policy "Moderación lee los descartes" on public.convocatorias_descartes
  for select to authenticated
  using (public.es_moderador());

select cron.schedule(
  'convocatorias-descartes-retencion',
  '50 4 * * *',
  $$delete from public.convocatorias_descartes where created_at < now() - interval '90 days'$$
);

-- 3. Castings gratis: 1 al mes, con revisión manual --------------------------

create table public.castings_publicaciones (
  casting_id uuid primary key,  -- sin FK a propósito: debe sobrevivir al DELETE del casting
  user_id uuid not null references public.profiles (id) on delete cascade,
  publicada_at timestamptz not null default now()
);

comment on table public.castings_publicaciones is
  'Una fila por casting, sellada en su PRIMERA publicación por castings_sync_estado(). Base del cupo mensual del plan gratuito: no cambia al cerrar, cancelar, borrar ni reeditar. Solo funciones SECURITY DEFINER.';

create index castings_publicaciones_usuario_mes on public.castings_publicaciones (user_id, publicada_at);

alter table public.castings_publicaciones enable row level security;
revoke all on public.castings_publicaciones from public, anon, authenticated;

-- Castings ya publicados alguna vez (para que cuenten en su mes).
insert into public.castings_publicaciones (casting_id, user_id, publicada_at)
select id, user_id, coalesce(publicado_at, created_at)
from public.castings
where publicado_at is not null
on conflict (casting_id) do nothing;

create or replace function public.castings_publicados_en_mes(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = 'public'
as $$
  select count(*)::integer
  from public.castings_publicaciones
  where user_id = p_user
    and publicada_at >= date_trunc('month', now());
$$;

revoke execute on function public.castings_publicados_en_mes(uuid) from public, anon, authenticated;

-- Para la interfaz: el cupo de quien consulta (publicados este mes y si tiene
-- uno esperando revisión). Sin parámetro: nunca el de otra persona.
create or replace function public.mi_cupo_castings()
returns table (publicados_mes integer, en_revision integer)
language sql
stable
security definer
set search_path = 'public'
as $$
  select
    case when auth.uid() is null then 0 else public.castings_publicados_en_mes(auth.uid()) end,
    (select count(*)::integer from public.castings where user_id = auth.uid() and estado = 'pendiente_revision');
$$;

revoke execute on function public.mi_cupo_castings() from public, anon;
grant execute on function public.mi_cupo_castings() to authenticated;

create or replace function public.castings_sync_estado()
returns trigger
language plpgsql
security definer
set search_path = 'public'
as $$
declare
  v_plan text;
  v_limite integer;
  v_activos integer;
  v_regla_motivo text;
begin
  -- Reeditar el texto de un casting publicado lo devuelve a revisión.
  if tg_op = 'UPDATE'
     and old.estado = 'publicado'
     and new.estado = 'publicado'
     and (
       new.descripcion is distinct from old.descripcion
       or new.sinopsis is distinct from old.sinopsis
       or new.perfil_descripcion is distinct from old.perfil_descripcion
     )
  then
    new.estado := 'pendiente_revision';
  end if;

  -- Solo moderación fija 'publicado' o 'rechazado'.
  if new.estado in ('publicado', 'rechazado') then
    if not public.es_moderador() then
      new.estado := 'pendiente_revision';
    end if;
  end if;

  select plan into v_plan from public.profiles where id = new.user_id;

  if new.estado = 'pendiente_revision' then
    -- [gratis] Al enviarlo a revisión: un casting gratis al mes y uno en
    -- revisión cada vez. Moderación puede devolverlo a revisión sin límite.
    if coalesce(v_plan, 'gratuito') = 'gratuito'
       and (tg_op = 'INSERT' or old.estado is distinct from 'pendiente_revision')
       and not public.es_moderador()
    then
      if public.castings_publicados_en_mes(new.user_id) >= 1
         and not exists (select 1 from public.castings_publicaciones where casting_id = new.id)
      then
        raise exception 'El plan Gratuito permite 1 casting al mes y ya lo has usado. Podrás publicar otro el mes que viene, o con un plan de pago.';
      end if;
      if exists (
        select 1 from public.castings
        where user_id = new.user_id and estado = 'pendiente_revision' and id <> new.id
      ) then
        raise exception 'Ya tienes un casting en revisión. Espera a que lo revisemos antes de enviar otro.';
      end if;
    end if;

    select motivo into v_regla_motivo
    from public.moderacion_reglas
    where activo = true
      and (
        (tipo = 'palabra' and (
          new.descripcion ilike '%' || patron || '%'
          or new.sinopsis ilike '%' || patron || '%'
          or new.perfil_descripcion ilike '%' || patron || '%'
        ))
        or
        (tipo = 'regex' and (
          new.descripcion ~* patron
          or new.sinopsis ~* patron
          or new.perfil_descripcion ~* patron
        ))
      )
    limit 1;

    if found then
      new.motivo_filtro := v_regla_motivo;
    elsif coalesce(v_plan, 'gratuito') = 'gratuito' then
      -- [gratis] Sin publicación automática: lo publica moderación.
      new.motivo_filtro := null;
    else
      v_limite := case v_plan
        when 'premium'   then 3
        when 'destacado' then 10
        when 'empresas'  then null
        else 0
      end;

      if v_limite is not null then
        select count(*) into v_activos
        from public.castings
        where user_id = new.user_id
          and estado = 'publicado'
          and id <> new.id;

        if v_activos >= v_limite then
          raise exception 'Límite de castings activos alcanzado para tu plan (%). Cierra alguno antes de publicar otro.', v_limite;
        end if;
      end if;

      new.estado := 'publicado';
      new.motivo_filtro := null;
    end if;
  end if;

  -- [gratis] Primera publicación: comprueba el mes (también cuando publica
  -- moderación) y la sella en el registro.
  if new.estado = 'publicado'
     and (tg_op = 'INSERT' or old.estado is distinct from 'publicado')
     and not exists (select 1 from public.castings_publicaciones where casting_id = new.id)
  then
    if coalesce(v_plan, 'gratuito') = 'gratuito' and public.castings_publicados_en_mes(new.user_id) >= 1 then
      raise exception 'Este perfil del plan Gratuito ya ha publicado su casting del mes.';
    end if;
    insert into public.castings_publicaciones (casting_id, user_id, publicada_at)
    values (new.id, new.user_id, now())
    on conflict (casting_id) do nothing;
  end if;

  new.publicado := (new.estado = 'publicado');
  return new;
end;
$$;

-- Crear castings deja de exigir plan de pago: el límite lo pone el trigger.
drop policy if exists "Casting propio - creación" on public.castings;
create policy "Casting propio - creación" on public.castings
  for insert
  with check (auth.uid() = user_id);
