import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { PGlite } from '@electric-sql/pglite'
import { baseConMigraciones, MOD, U1, U2, type Resultado } from '@/lib/espacios/__tests__/pglite'

/**
 * Migración 20261203120000_convocatorias_castings_fase1 en PostgreSQL real
 * (PGlite): castings gratis (1 al mes, revisión manual), planes de pago sin
 * cambios, tabla de descartes y tipo «casting».
 */
const MIGRACION = readFileSync(path.resolve(__dirname, '../../../supabase/migrations/20261203120000_convocatorias_castings_fase1.sql'), 'utf8').replace(/\r\n/g, '\n')

const PREVIO = `
  create role service_role nologin;
  alter table public.profiles add column plan text not null default 'gratuito';
  create table public.calls (id uuid primary key default gen_random_uuid(), category text,
    constraint calls_category_check check (category in ('festival','premio','residencia','beca','ayuda')));
  create table public.castings (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references public.profiles(id),
    estado text not null default 'borrador',
    publicado boolean not null default false,
    publicado_at timestamptz,
    created_at timestamptz not null default now(),
    descripcion text, sinopsis text, perfil_descripcion text, motivo_filtro text);
  alter table public.castings enable row level security;
  create policy "Casting propio - lectura" on public.castings for select using (auth.uid() = user_id);
  create policy "Casting propio - edición" on public.castings for update using (auth.uid() = user_id);
  create policy "Moderación" on public.castings for all using (public.es_moderador());
  create function public.plan_de_pago() returns boolean language sql stable security definer set search_path = 'public' as
    $$ select exists (select 1 from public.profiles where id = auth.uid() and plan <> 'gratuito') $$;
  create policy "Casting propio - creación" on public.castings for insert with check (auth.uid() = user_id and public.plan_de_pago());
`

let db: PGlite
let como: (rol: 'anon' | 'authenticated', uid: string | null, sql: string) => Promise<Resultado>

beforeAll(async () => {
  ({ db, como } = await baseConMigraciones([], PREVIO))
  await db.exec(MIGRACION)
  await db.exec(`create trigger trg_castings_sync_estado before insert or update of estado, descripcion, sinopsis, perfil_descripcion
    on public.castings for each row execute function public.castings_sync_estado();`)
}, 60_000)

beforeEach(async () => {
  await db.exec(`delete from castings; delete from castings_publicaciones; update profiles set plan = 'gratuito';`)
})

const crear = (uid: string, estado = 'pendiente_revision') =>
  como('authenticated', uid, `insert into castings (user_id, estado, descripcion) values ('${uid}', '${estado}', 'Buscamos actriz') returning id, estado`)
const publicar = (id: string) => como('authenticated', MOD, `update castings set estado = 'publicado' where id = '${id}' returning estado`)

describe('castings del plan gratuito', () => {
  it('cualquier cuenta puede crear borradores y enviar a revisión, que no se publica solo', async () => {
    expect((await crear(U1, 'borrador')).filas[0]).toMatchObject({ estado: 'borrador' })
    const r = await crear(U1)
    expect(r.error).toBeNull()
    expect(r.filas[0]).toMatchObject({ estado: 'pendiente_revision' })
  })

  it('uno en revisión cada vez', async () => {
    await crear(U1)
    expect((await crear(U1)).error).toMatch(/Ya tienes un casting en revisión/)
  })

  it('moderación lo publica y cuenta el mes; el segundo del mes ya no se puede enviar', async () => {
    const id = (await crear(U1)).filas[0].id as string
    expect((await publicar(id)).filas[0]).toMatchObject({ estado: 'publicado' })
    expect((await db.query(`select count(*)::int n from castings_publicaciones where user_id = '${U1}'`)).rows[0]).toEqual({ n: 1 })
    expect((await crear(U1)).error).toMatch(/1 casting al mes/)
  })

  it('cerrarlo o borrarlo no libera la plaza del mes', async () => {
    const id = (await crear(U1)).filas[0].id as string
    await publicar(id)
    await db.exec(`delete from castings where id = '${id}'`)
    expect((await crear(U1)).error).toMatch(/1 casting al mes/)
  })

  it('el mes siguiente vuelve a tener plaza', async () => {
    const id = (await crear(U1)).filas[0].id as string
    await publicar(id)
    await db.exec(`update castings_publicaciones set publicada_at = date_trunc('month', now()) - interval '1 day'`)
    await db.exec(`update castings set estado = 'cerrado' where id = '${id}'`)
    expect((await crear(U1)).error).toBeNull()
  })

  it('moderación tampoco puede publicar un segundo casting gratis en el mismo mes', async () => {
    const a = (await crear(U1)).filas[0].id as string
    await publicar(a)
    await db.exec(`insert into castings (user_id, estado) values ('${U1}', 'borrador')`)
    const b = (await db.query<{ id: string }>(`select id from castings where user_id = '${U1}' and estado = 'borrador'`)).rows[0].id
    expect((await publicar(b)).error).toMatch(/ya ha publicado su casting del mes/)
  })

  it('el cupo es de cada persona', async () => {
    await publicar((await crear(U1)).filas[0].id as string)
    expect((await crear(U2)).error).toBeNull()
  })
})

describe('planes de pago: sin cambios', () => {
  it('se publican solos si pasan el filtro; Premium tiene 3 activos a la vez', async () => {
    await db.exec(`update profiles set plan = 'premium' where id = '${U1}'`)
    for (let i = 0; i < 3; i++) expect((await crear(U1)).filas[0]).toMatchObject({ estado: 'publicado' })
    expect((await crear(U1)).error).toMatch(/Límite de castings activos alcanzado para tu plan \(3\)/)
  })

  it('Empresas sin límite', async () => {
    await db.exec(`update profiles set plan = 'empresas' where id = '${U1}'`)
    for (let i = 0; i < 5; i++) expect((await crear(U1)).filas[0]).toMatchObject({ estado: 'publicado' })
  })

  it('una regla de moderación lo deja en revisión con su motivo, en cualquier plan', async () => {
    await db.exec(`insert into moderacion_reglas (patron, motivo) values ('estafa', 'Posible estafa')`)
    await db.exec(`update profiles set plan = 'premium' where id = '${U1}'`)
    const r = await como('authenticated', U1, `insert into castings (user_id, estado, descripcion) values ('${U1}', 'pendiente_revision', 'una estafa') returning estado, motivo_filtro`)
    expect(r.filas[0]).toEqual({ estado: 'pendiente_revision', motivo_filtro: 'Posible estafa' })
    await db.exec(`delete from moderacion_reglas`)
  })
})

describe('mi_cupo_castings', () => {
  it('cuenta lo de quien consulta', async () => {
    await crear(U1)
    expect((await como('authenticated', U1, 'select * from mi_cupo_castings()')).filas[0]).toEqual({ publicados_mes: 0, en_revision: 1 })
    expect((await como('anon', null, 'select * from mi_cupo_castings()')).error).toMatch(/permission denied/)
  })
})

describe('descartes y tipo casting', () => {
  it('la tabla de descartes: motivos cerrados, solo la lee moderación y se borra a los 90 días', async () => {
    await db.exec(`insert into convocatorias_descartes (lote, fuente, quien, titulo, url, motivo) values
      ('GALERTAS-2026-12-03', 'GALERTAS', 'make', 'x', 'https://a.b', 'no_escenica'),
      ('GALERTAS-2026-12-03', 'GALERTAS', 'web', 'y', 'https://c.d', 'duplicada')`)
    await expect(db.exec(`insert into convocatorias_descartes (lote, fuente, quien, motivo) values ('L', 'F', 'web', 'porque_si')`)).rejects.toThrow(/check/)
    expect((await como('authenticated', U1, 'select * from convocatorias_descartes')).filas).toHaveLength(0)
    expect((await como('authenticated', MOD, 'select * from convocatorias_descartes')).filas).toHaveLength(2)
    expect((await como('anon', null, 'select * from convocatorias_descartes')).error).toMatch(/permission denied/)
    const job = (await db.query<{ command: string }>(`select command from cron.job where jobname = 'convocatorias-descartes-retencion'`)).rows[0]
    expect(job.command).toContain("interval '90 days'")
  })

  it('las convocatorias admiten el tipo casting', async () => {
    await db.exec(`insert into calls (category) values ('casting')`)
    await expect(db.exec(`insert into calls (category) values ('audicion')`)).rejects.toThrow(/check/)
  })

  it('calls_sync_estado solo cambia en excluir los castings de la publicación automática de BDNS', () => {
    const anterior = readFileSync(path.resolve(__dirname, '../../../supabase/migrations/20261007090000_convocatorias_bdns_autopublicacion_y_cierre.sql'), 'utf8').replace(/\r\n/g, '\n')
    const cuerpo = (s: string) => s.slice(s.indexOf('create or replace function public.calls_sync_estado()'), s.indexOf('$$;', s.indexOf('create or replace function public.calls_sync_estado()')))
    const quitarCambio = cuerpo(MIGRACION)
      .replace("      -- [casting] Un casting nunca se publica solo, venga del lote que venga.\n", '')
      .replace("\n        and new.category is distinct from 'casting';", ';')
    expect(quitarCambio).toBe(cuerpo(anterior))
  })
})
