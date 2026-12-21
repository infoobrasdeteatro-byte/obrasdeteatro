import { describe, it, expect, beforeAll } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { baseConMigraciones, MOD, type Resultado } from '@/lib/espacios/__tests__/pglite'

/** La migración 20261221120000_agente_equipo ejecutada en PGlite. */

const TABLAS = ['agente_llaves', 'agente_propuestas', 'agente_candidatos', 'agente_registro', 'correos_enviados']

let db: PGlite
let como: (rol: 'anon' | 'authenticated', uid: string | null, sql: string) => Promise<Resultado>

beforeAll(async () => {
  ({ db, como } = await baseConMigraciones(['20261221120000_agente_equipo.sql'], `
    create role service_role nologin;
    create table public.correos_entrantes (id uuid primary key);
  `))
}, 60_000)

describe('agente', () => {
  it.each(TABLAS)('%s no es accesible desde el cliente, ni para el equipo', async tabla => {
    expect((await como('anon', null, `select * from ${tabla}`)).error).toMatch(/permission/)
    expect((await como('authenticated', MOD, `select * from ${tabla}`)).error).toMatch(/permission/)
    expect((await como('authenticated', MOD, `delete from ${tabla}`)).error).toMatch(/permission/)
  })

  it('una propuesta nace pendiente y no se puede rechazar sin nota', async () => {
    await db.exec(`insert into agente_propuestas (seccion, tipo_accion, resumen, motivo) values ('S', 'aprobar_casting', 'r', 'm')`)
    const r = await db.query(`select estado from agente_propuestas`)
    expect(r.rows).toEqual([{ estado: 'pendiente' }])
    await expect(db.exec(`update agente_propuestas set estado = 'rechazada'`)).rejects.toThrow(/rechazo_con_nota/)
    await db.exec(`update agente_propuestas set estado = 'rechazada', nota_renee = 'no'`)
  })

  it('cada cambio de un candidato queda con su fecha', async () => {
    await db.exec(`insert into agente_candidatos (nombre, programa) values ('Ana', 'embajador')`)
    await db.exec(`update agente_candidatos set estado = 'respondio', notas = 'sí'`)
    const r = await db.query<{ historial: { campo: string; valor: string | null; at: string }[] }>(`select historial from agente_candidatos`)
    expect(r.rows[0].historial.map(h => [h.campo, h.valor])).toEqual([['estado', 'propuesto'], ['estado', 'respondio'], ['notas', null]])
    expect(r.rows[0].historial.every(h => h.at)).toBe(true)
  })

  it('solo se guarda el hash de la llave', async () => {
    await expect(db.exec(`insert into agente_llaves (nombre, prefijo, hash) values ('Muse', 'odt_agente_abc', 'odt_agente_en_claro')`)).rejects.toThrow(/hash/)
    await db.exec(`insert into agente_llaves (nombre, prefijo, hash) values ('Muse', 'odt_agente_abc', '${'a'.repeat(64)}')`)
    const r = await db.query<{ dias: number }>(`select extract(day from caduca_at - creada_at)::int as dias from agente_llaves`)
    expect(r.rows[0].dias).toBe(90)
  })
})
