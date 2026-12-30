import { describe, it, expect, beforeAll, beforeEach } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { baseConMigraciones } from '@/lib/espacios/__tests__/pglite'
import { LIMITE_DIARIO_NOTICIAS } from '../presentacion'

/**
 * El trigger noticias_guarda() con las migraciones reales (la original y la
 * que sube el límite a 25) ejecutadas en PGlite.
 */

let db: PGlite
let fuente: string

beforeAll(async () => {
  ({ db } = await baseConMigraciones([
    '20261002171457_noticias_categorias.sql',
    '20261002171513_noticias_fuentes.sql',
    '20261002171538_noticias.sql',
    '20261002171606_noticias_registro_y_guarda.sql',
    '20261230193455_noticias_limite_25.sql',
  ], `create role service_role nologin; create extension pg_trgm with schema public;`, { pg_trgm }))
  await db.exec(`insert into noticias_fuentes (nombre, dominio, pais_code, tipo_fuente, estado_permiso, activa)
    values ('F', 'f.es', 'ES', 'fuente_publica_reutilizable', 'no_necesario', true)`)
  fuente = (await db.query<{ id: string }>(`select id from noticias_fuentes where dominio = 'f.es'`)).rows[0].id
}, 60_000)

beforeEach(async () => { await db.exec('delete from noticias') })

/** n noticias ya publicadas hoy (hora de Madrid) y una candidata lista para publicar. */
async function preparar(n: number) {
  await db.exec(`insert into noticias (titular, resumen, categoria_id, pais_code, fuente_id, url_original, origen, estado)
    select 't' || g, 'r', (select id from noticias_categorias limit 1), 'ES', '${fuente}', 'https://f.es/' || g, 'make', 'candidata'
    from generate_series(1, ${n + 1}) g`)
  await db.exec(`update noticias set estado = 'publicada' where url_original in (select url_original from noticias order by url_original limit ${n})`)
  return (await db.query<{ id: string }>(`select id from noticias where estado = 'candidata'`)).rows[0].id
}
const publicar = (id: string) => db.exec(`update noticias set estado = 'publicada' where id = '${id}'`)

describe('límite diario de publicaciones', () => {
  it('la constante de la web coincide con la de la base', () => {
    expect(LIMITE_DIARIO_NOTICIAS).toBe(25)
  })

  it('con 24 publicadas hoy, la 25.ª se publica', async () => {
    const id = await preparar(24)
    await publicar(id)
    expect((await db.query(`select 1 from noticias where estado = 'publicada'`)).rows).toHaveLength(25)
  })

  it('con 25 publicadas hoy, la 26.ª se rechaza con el mensaje de 25', async () => {
    const id = await preparar(25)
    await expect(publicar(id)).rejects.toThrow(/Límite diario alcanzado: ya se han publicado 25 noticias hoy/)
    expect((await db.query(`select estado from noticias where id = '${id}'`)).rows).toEqual([{ estado: 'candidata' }])
  })

  it('el comentario de la función dice 25', async () => {
    const r = await db.query<{ d: string }>(`select obj_description('public.noticias_guarda()'::regprocedure) d`)
    expect(r.rows[0].d).toContain('límite de 25 publicaciones por día')
  })
})
