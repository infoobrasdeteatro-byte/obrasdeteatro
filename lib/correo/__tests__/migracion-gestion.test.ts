import { describe, it, expect, beforeAll } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { baseConMigraciones, MOD, type Resultado } from '@/lib/espacios/__tests__/pglite'

/**
 * 20261204120000_correo_clasificacion_gestion en PGlite: señales y
 * categoría manual, borrado de copias solo para admin y la tabla de
 * remitentes marcados (solo admin lee, marca y desmarca).
 */

let db: PGlite
let como: (rol: 'anon' | 'authenticated', uid: string | null, sql: string) => Promise<Resultado>

const ADMIN = '00000000-0000-0000-0000-0000000000ad'
const PREVIO = `
  create role service_role nologin bypassrls;
  grant usage on schema public to service_role;
`

beforeAll(async () => {
  ({ db, como } = await baseConMigraciones(['20261029120000_correos_entrantes.sql', '20261204120000_correo_clasificacion_gestion.sql'], PREVIO))
  await db.exec(`
    insert into profiles values ('${ADMIN}', 'admin');
    insert into profile_roles values ('${ADMIN}', 'admin');
    insert into correos_entrantes (resend_email_id, buzon, remitente_email, asunto, categoria)
    values ('e1', 'gmail', 'news@team.semrush.com', 'Newsletter', 'persona'), ('e2', 'gmail', 'ana@x.com', 'Hola', 'persona');
  `)
}, 60_000)

describe('correos_entrantes: señales, categoría manual y borrado', () => {
  it('las columnas nuevas nacen vacías y admin puede cambiarlas', async () => {
    expect((await db.query(`select senales, categoria_manual from correos_entrantes where resend_email_id = 'e1'`)).rows[0])
      .toEqual({ senales: [], categoria_manual: false })
    const r = await como('authenticated', ADMIN, `update correos_entrantes set categoria = 'servicio', categoria_manual = true, senales = '{regla:semrush.com}' where resend_email_id = 'e1' returning categoria`)
    expect(r.error).toBeNull()
    expect(r.filas).toHaveLength(1)
  })

  it('moderación no borra (ni ve) nada; admin borra la copia', async () => {
    const m = await como('authenticated', MOD, `delete from correos_entrantes where resend_email_id = 'e2' returning id`)
    expect(m.filas).toHaveLength(0)
    expect((await como('anon', null, `delete from correos_entrantes`)).error).toMatch(/permission denied/)
    const a = await como('authenticated', ADMIN, `delete from correos_entrantes where resend_email_id = 'e2' returning id`)
    expect(a.error).toBeNull()
    expect(a.filas).toHaveLength(1)
  })
})

describe('correo_remitentes', () => {
  it('admin marca, lee y desmarca; moderación y anon no', async () => {
    const ins = await como('authenticated', ADMIN, `insert into correo_remitentes (patron, categoria) values ('semrush.com', 'servicio') returning creado_por`)
    expect(ins.error).toBeNull()
    expect(ins.filas[0].creado_por).toBe(ADMIN)
    expect((await como('authenticated', MOD, `select * from correo_remitentes`)).filas).toHaveLength(0)
    expect((await como('authenticated', MOD, `insert into correo_remitentes (patron) values ('x.com')`)).error).toMatch(/row-level security/)
    expect((await como('anon', null, `select * from correo_remitentes`)).error).toMatch(/permission denied/)
    expect((await como('authenticated', ADMIN, `delete from correo_remitentes where patron = 'semrush.com' returning id`)).filas).toHaveLength(1)
  })

  it.each([['Mayusculas.com'], ['@x.com'], ['con espacio.com'], ['ab']])('rechaza el patrón «%s»', async patron => {
    await expect(db.query(`insert into correo_remitentes (patron) values ('${patron}')`)).rejects.toThrow()
  })

  it('un patrón no se repite', async () => {
    await db.query(`insert into correo_remitentes (patron) values ('x.com')`)
    await expect(db.query(`insert into correo_remitentes (patron) values ('x.com')`)).rejects.toThrow(/unique|duplicate/i)
  })
})
