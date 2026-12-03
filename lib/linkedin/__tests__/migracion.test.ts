import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { PGlite } from '@electric-sql/pglite'
import { baseConMigraciones, MOD, U1, type Resultado } from '@/lib/espacios/__tests__/pglite'

/**
 * Migración 20261204100000_linkedin_publicaciones en PostgreSQL real (PGlite):
 * restricciones, updated_at y RLS (solo administración lee; nadie escribe
 * con sesión).
 */
const MIGRACION = readFileSync(path.resolve(__dirname, '../../../supabase/migrations/20261204100000_linkedin_publicaciones.sql'), 'utf8')

const ADMIN = '00000000-0000-0000-0000-0000000000ad'
const PREVIO = `
  create function public.es_admin() returns boolean language sql stable security definer set search_path = 'public' as
    $$ select exists (select 1 from public.profile_roles where profile_id = auth.uid() and role = 'admin') $$;
`

let db: PGlite
let como: (rol: 'anon' | 'authenticated', uid: string | null, sql: string) => Promise<Resultado>

beforeAll(async () => {
  ({ db, como } = await baseConMigraciones([], PREVIO))
  await db.exec(MIGRACION)
  await db.exec(`insert into profiles values ('${ADMIN}', 'admin'); insert into profile_roles values ('${ADMIN}', 'admin');`)
}, 60_000)

beforeEach(async () => { await db.exec('delete from linkedin_publicaciones') })

const BASE: Record<string, string> = {
  lote: `'2026-12-07'`, tipo: `'convocatoria'`, tema: `'convocatoria:1'`, titulo: `'Premio'`, texto: `'Texto'`,
  enlace_url: `'https://www.obrasdeteatro.com/convocatoria/1'`, fecha_prevista: `'2026-12-08'`,
}
const insertar = (cambios: Record<string, string> = {}) => {
  const v = { ...BASE, ...cambios }
  return db.query<{ id: string; estado: string; intentos: number }>(
    `insert into linkedin_publicaciones (${Object.keys(v).join(', ')}) values (${Object.values(v).join(', ')}) returning id, estado, intentos`)
}

describe('linkedin_publicaciones', () => {
  it('un borrador nace pendiente y sin intentos', async () => {
    expect((await insertar()).rows[0]).toMatchObject({ estado: 'pendiente', intentos: 0 })
  })

  it.each([
    ['un estado desconocido', { estado: `'otro'` }],
    ['un tipo desconocido', { tipo: `'podcast'` }],
    ['una imagen http', { imagen_url: `'http://x.org/a.png'` }],
    ['un enlace que no es https', { enlace_url: `'javascript:alert(1)'` }],
    ['un texto vacío', { texto: `'   '` }],
  ])('rechaza %s', async (_n, cambio) => {
    await expect(insertar(cambio)).rejects.toThrow()
  })

  it('un tema no se repite dentro del mismo lote', async () => {
    await insertar()
    await expect(insertar()).rejects.toThrow(/duplicate|unique/i)
  })

  it('updated_at cambia al actualizar', async () => {
    const { rows } = await db.query<{ id: string; updated_at: string }>(`insert into linkedin_publicaciones (lote, tipo, tema, titulo, texto, enlace_url, fecha_prevista, updated_at)
      values ('2026-12-07', 'ciudad', 'ciudad:es/madrid', 'Madrid', 'Texto', 'https://www.obrasdeteatro.com/espacios/es/madrid', '2026-12-10', '2020-01-01') returning id, updated_at`)
    await db.query(`update linkedin_publicaciones set estado = 'aprobada' where id = '${rows[0].id}'`)
    const despues = await db.query<{ updated_at: string }>(`select updated_at from linkedin_publicaciones where id = '${rows[0].id}'`)
    expect(new Date(despues.rows[0].updated_at).getFullYear()).toBeGreaterThan(2020)
  })

  it('solo administración lee; moderación, usuarios y anónimos no', async () => {
    await insertar()
    expect((await como('authenticated', ADMIN, 'select id from linkedin_publicaciones')).filas).toHaveLength(1)
    expect((await como('authenticated', MOD, 'select id from linkedin_publicaciones')).filas).toHaveLength(0)
    expect((await como('authenticated', U1, 'select id from linkedin_publicaciones')).filas).toHaveLength(0)
    expect((await como('anon', null, 'select id from linkedin_publicaciones')).error).toMatch(/permission denied/)
  })

  it('nadie escribe con sesión, ni siquiera administración', async () => {
    const { rows } = await insertar()
    expect((await como('authenticated', ADMIN, `update linkedin_publicaciones set estado = 'publicada' where id = '${rows[0].id}'`)).error).toMatch(/permission denied/)
    expect((await como('authenticated', ADMIN, `insert into linkedin_publicaciones (lote, tipo, tema, titulo, texto, enlace_url, fecha_prevista)
      values ('2026-12-07', 'espacio', 'espacio:x', 'X', 'T', 'https://www.obrasdeteatro.com/espacios/x', '2026-12-08')`)).error).toMatch(/permission denied/)
    expect((await como('authenticated', ADMIN, `delete from linkedin_publicaciones`)).error).toMatch(/permission denied/)
  })
})
