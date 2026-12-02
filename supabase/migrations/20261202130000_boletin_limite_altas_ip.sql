-- Proscenio: límite de altas por conexión (antirrobots).
--
-- Del 30-11 al 02-12-2026 un robot dio de alta en el formulario del pie más
-- de 100 direcciones ajenas: cada alta envía un correo de confirmación desde
-- obrasdeteatro.com a alguien que no lo pidió (cupo de Resend y reputación).
-- Además de Turnstile, la web limita a 3 altas por hora desde la misma
-- conexión. Este archivo guarda solo el hash de la IP (HMAC con un secreto
-- del servidor, nunca la IP) y la hora, y se borra a las 24 horas.
--
-- Solo la usa el servidor con la clave de servicio: RLS activada sin
-- políticas y sin permisos para anon ni authenticated.

create table public.boletin_altas_ip (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

comment on table public.boletin_altas_ip is
  'Altas de Proscenio por hash de IP, para el límite de 3 por hora. Solo servidor; se borran a las 24 h.';

create index boletin_altas_ip_reciente on public.boletin_altas_ip (ip_hash, created_at);

alter table public.boletin_altas_ip enable row level security;
revoke all on public.boletin_altas_ip from public, anon, authenticated;

-- Comprueba y apunta en un solo paso (con un cerrojo por hash, para que dos
-- peticiones a la vez no se cuelen las dos). true: cabe y queda apuntada;
-- false: ya hay p_maximo en la última hora y no se apunta nada.
create or replace function public.boletin_registrar_alta_ip(p_ip_hash text, p_maximo int default 3)
  returns boolean
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_recientes int;
begin
  if p_ip_hash is null or length(p_ip_hash) = 0 then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtext('boletin_altas_ip:' || p_ip_hash));

  delete from public.boletin_altas_ip where created_at < now() - interval '24 hours';

  select count(*) into v_recientes
  from public.boletin_altas_ip
  where ip_hash = p_ip_hash
    and created_at > now() - interval '1 hour';

  if v_recientes >= p_maximo then
    return false;
  end if;

  insert into public.boletin_altas_ip (ip_hash) values (p_ip_hash);
  return true;
end;
$$;

revoke execute on function public.boletin_registrar_alta_ip(text, int) from public, anon, authenticated;
grant execute on function public.boletin_registrar_alta_ip(text, int) to service_role;
