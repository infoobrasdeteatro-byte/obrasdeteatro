import { describe, it, expect, beforeAll, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { PGlite } from '@electric-sql/pglite'
import { baseConMigraciones, type Resultado } from '@/lib/espacios/__tests__/pglite'
import { verificarTurnstile } from '@/lib/seguridad/turnstile'
import { hashIpBoletin } from '../boletin'

/** La migración 20261202130000_boletin_limite_altas_ip en PostgreSQL real (PGlite). */
let db: PGlite
let como: (rol: 'anon' | 'authenticated', uid: string | null, sql: string) => Promise<Resultado>

beforeAll(async () => {
  ({ db, como } = await baseConMigraciones([], 'create role service_role nologin;'))
  await db.exec(readFileSync(path.resolve(__dirname, '../../../supabase/migrations/20261202130000_boletin_limite_altas_ip.sql'), 'utf8'))
}, 60_000)

const alta = async (hash: string) => (await db.query<{ ok: boolean }>(`select public.boletin_registrar_alta_ip('${hash}', 3) as ok`)).rows[0].ok

describe('límite de altas por conexión', () => {
  it('3 por hora desde la misma conexión; la cuarta no se apunta', async () => {
    expect([await alta('h1'), await alta('h1'), await alta('h1'), await alta('h1')]).toEqual([true, true, true, false])
    expect((await db.query(`select count(*)::int as n from boletin_altas_ip where ip_hash = 'h1'`)).rows[0]).toEqual({ n: 3 })
    expect(await alta('h2')).toBe(true)
  })

  it('pasada la hora vuelve a caber, y a las 24 h se borra', async () => {
    await db.exec(`update boletin_altas_ip set created_at = now() - interval '61 minutes' where ip_hash = 'h1'`)
    expect(await alta('h1')).toBe(true)
    await db.exec(`update boletin_altas_ip set created_at = now() - interval '25 hours' where ip_hash = 'h2'`)
    await alta('h3')
    expect((await db.query(`select count(*)::int as n from boletin_altas_ip where ip_hash = 'h2'`)).rows[0]).toEqual({ n: 0 })
  })

  it('sin hash no apunta nada', async () => {
    expect(await alta('')).toBe(false)
  })

  it('anon y usuarios no pueden leer la tabla ni llamar a la función', async () => {
    expect((await como('anon', null, `select * from boletin_altas_ip`)).error).toMatch(/permission denied/)
    expect((await como('authenticated', null, `select public.boletin_registrar_alta_ip('x', 3)`)).error).toMatch(/permission denied/)
  })
})

describe('hash de la IP de las altas', () => {
  it('no guarda la IP, es estable y distinto del de las sugerencias', () => {
    const h = hashIpBoletin('203.0.113.7', 's')
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(h).toBe(hashIpBoletin('203.0.113.7', 's'))
    expect(h).not.toBe(hashIpBoletin('203.0.113.8', 's'))
    expect(() => hashIpBoletin('1.1.1.1', '')).toThrow(/SUGERENCIAS_IP_SECRET/)
  })
})

describe('verificarTurnstile', () => {
  it('falla cerrado sin clave, sin token o si Cloudflare no responde', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ success: true })))
    expect(await verificarTurnstile('t', null, undefined, fetcher)).toBe(false)
    expect(await verificarTurnstile('', null, 's', fetcher)).toBe(false)
    expect(await verificarTurnstile(null, null, 's', fetcher)).toBe(false)
    expect(fetcher).not.toHaveBeenCalled()
    expect(await verificarTurnstile('t', null, 's', vi.fn(async () => { throw new Error('red') }))).toBe(false)
  })

  it('pregunta a Cloudflare con la clave, el token y la IP, y respeta su respuesta', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ success: false })))
    expect(await verificarTurnstile('t', '203.0.113.7', 's', fetcher)).toBe(false)
    const cuerpo = (fetcher.mock.calls[0] as unknown as [string, { body: URLSearchParams }])[1].body
    expect(Object.fromEntries(cuerpo)).toEqual({ secret: 's', response: 't', remoteip: '203.0.113.7' })
    expect(await verificarTurnstile('t', null, 's', vi.fn(async () => new Response(JSON.stringify({ success: true }))))).toBe(true)
  })
})
