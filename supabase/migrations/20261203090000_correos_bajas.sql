-- Bajas de los recordatorios por correo, por tipo.
--
-- Los recordatorios (perfil incompleto, confirmar la cuenta, Elenco
-- Fundador y Embajadores de Escena) llevan enlace de baja y cabecera
-- List-Unsubscribe. Quien se da de baja deja de recibir solo ese tipo; los
-- correos necesarios de la cuenta (confirmación del registro, contraseña,
-- reclamación de ficha) no consultan esta tabla.
--
-- Solo la usa el servidor con la clave de servicio (la baja llega por un
-- token firmado, sin sesión): RLS activada sin políticas y sin permisos
-- para anon ni authenticated.

create table public.correos_bajas (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null check (tipo in ('perfil_incompleto', 'confirmar_cuenta', 'elenco', 'embajadores')),
  created_at timestamptz not null default now(),
  primary key (profile_id, tipo)
);

comment on table public.correos_bajas is
  'Bajas de los recordatorios por correo, por tipo. Solo servidor. Los correos necesarios de la cuenta no la consultan.';

create index correos_bajas_tipo on public.correos_bajas (tipo);

alter table public.correos_bajas enable row level security;
revoke all on public.correos_bajas from public, anon, authenticated;
