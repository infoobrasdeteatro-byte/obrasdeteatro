-- Límite diario de noticias publicadas: de 3 a 25 (Europe/Madrid, todas las
-- fuentes juntas), para poder publicar el mismo día las del día y las
-- acumuladas del anterior.
--
-- noticias_guarda() es la de 20261002171606 (ninguna migración posterior la
-- redefine) con SOLO tres cambios: el umbral (>= 25), el mensaje y el COMMENT.
-- Idempotente: create or replace.

create or replace function public.noticias_guarda()
returns trigger
language plpgsql
set search_path = 'public'
as $fn$
declare
  v_privilegiado boolean;
  v_previo text;
  v_fuente_activa boolean;
  v_hoy date;
  v_publicadas integer;
begin
  v_privilegiado := current_user not in ('anon', 'authenticated', 'service_role')
                    or public.es_moderador();

  -- URL en forma canónica (la unicidad se apoya en ella).
  if tg_op = 'INSERT' or new.url_original is distinct from old.url_original then
    new.url_original := public.noticias_normalizar_url(new.url_original);
  end if;

  -- Los sellos solo los pone este trigger.
  if tg_op = 'INSERT' then
    new.revisado_por := null;
    new.revisado_at  := null;
    new.publicado_at := null;
    new.retirada_at  := null;
    v_previo := 'candidata';

    if not v_privilegiado then
      new.estado := 'candidata';
      new.motivo_descarte := null;
      new.motivo_retirada := null;
      new.created_at := now();
    end if;
  else
    new.revisado_por := old.revisado_por;
    new.revisado_at  := old.revisado_at;
    new.publicado_at := old.publicado_at;
    new.retirada_at  := old.retirada_at;
    new.created_at   := old.created_at;
    v_previo := old.estado;

    if new.estado is distinct from old.estado and not v_privilegiado then
      raise exception 'Solo moderación puede cambiar el estado de una noticia (de % a %).', old.estado, new.estado
        using errcode = '42501';
    end if;
  end if;

  new.updated_at := now();

  if new.estado is distinct from v_previo then
    if not (
         (v_previo = 'candidata' and new.estado in ('publicada', 'descartada'))
      or (v_previo = 'publicada' and new.estado = 'retirada')
    ) then
      raise exception 'Transición de estado no permitida para una noticia: % -> %.', v_previo, new.estado
        using errcode = '23514';
    end if;

    if new.estado = 'publicada' then
      select activa into v_fuente_activa
      from public.noticias_fuentes
      where id = new.fuente_id;

      if not coalesce(v_fuente_activa, false) then
        raise exception 'No se puede publicar la noticia: su fuente no está activa (permiso pendiente o denegado, o fuente desactivada).'
          using errcode = '23514';
      end if;

      perform pg_advisory_xact_lock(hashtext('noticias_publicacion_diaria'));

      v_hoy := (now() at time zone 'Europe/Madrid')::date;

      select count(*) into v_publicadas
      from public.noticias
      where publicado_at is not null
        and (publicado_at at time zone 'Europe/Madrid')::date = v_hoy
        and id <> new.id;

      if v_publicadas >= 25 then
        raise exception 'Límite diario alcanzado: ya se han publicado 25 noticias hoy (%, hora de Madrid). La siguiente podrá publicarse a partir de las 00:00.', to_char(v_hoy, 'DD/MM/YYYY')
          using errcode = 'P0001';
      end if;

      new.publicado_at    := now();
      new.revisado_por    := auth.uid();
      new.revisado_at     := now();
      new.motivo_descarte := null;

    elsif new.estado = 'descartada' then
      new.revisado_por := auth.uid();
      new.revisado_at  := now();

    elsif new.estado = 'retirada' then
      new.retirada_at := now();
    end if;
  end if;

  return new;
end;
$fn$;

comment on function public.noticias_guarda() is
  'Trigger BEFORE de noticias: fuerza candidata para quien no modera, limita las transiciones, sella revisión/publicación/retirada, exige fuente activa y aplica el límite de 25 publicaciones por día (Europe/Madrid). No es SECURITY DEFINER a propósito.';

-- Registro de la migración (el editor SQL no lo hace solo).
do $$
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    insert into supabase_migrations.schema_migrations (version, name)
    values ('20261230193455', 'noticias_limite_25')
    on conflict (version) do nothing;
  end if;
end;
$$;
