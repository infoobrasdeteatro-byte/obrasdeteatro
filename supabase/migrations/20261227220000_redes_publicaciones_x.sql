-- Redes sociales: añade X (antes Twitter) como red manual, igual que Threads
-- y WhatsApp: se prepara y aprueba en /admin/redes, se publica a mano y se
-- marca como publicada. No pasa por Make.

alter table public.redes_publicaciones drop constraint redes_publicaciones_red_check;
alter table public.redes_publicaciones add constraint redes_publicaciones_red_check
  check (red in ('instagram', 'facebook', 'threads', 'whatsapp', 'x'));

alter table public.redes_publicaciones drop constraint redes_formato_de_la_red;
alter table public.redes_publicaciones add constraint redes_formato_de_la_red check (
  (red in ('instagram', 'facebook') and formato in ('imagen', 'reel'))
  or (red in ('threads', 'whatsapp', 'x') and formato in ('texto', 'imagen'))
);

alter table public.redes_publicaciones drop constraint redes_aprobada_solo_manual;
alter table public.redes_publicaciones add constraint redes_aprobada_solo_manual
  check (estado <> 'aprobada' or red in ('threads', 'whatsapp', 'x'));

comment on table public.redes_publicaciones is
  'Borradores y publicaciones de Instagram, Facebook, Threads, WhatsApp y X: revisión en /admin/redes, publicación por Make (IG/FB) o manual. Solo escribe el servidor.';
