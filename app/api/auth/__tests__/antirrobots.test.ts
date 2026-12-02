import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * /api/auth/reenviar-confirmacion y /api/auth/recuperar: sin Turnstile válido
 * no se pide nada a Supabase; pasado el límite por conexión, respuesta
 * neutra y tampoco; si el límite no se puede comprobar, falla cerrado.
 */
const e = vi.hoisted(() => ({
  turnstile: true,
  limite: 'cabe' as 'cabe' | 'lleno' | 'error',
  supabase: [] as string[],
  ambitos: [] as string[],
}))

vi.mock('@/lib/seguridad/turnstile', () => ({ verificarTurnstile: async (t: unknown) => e.turnstile && t === 'token-bueno' }))
vi.mock('@/lib/seguridad/limite-ip', () => ({ registrarIntento: async (_s: unknown, ambito: string) => { e.ambitos.push(ambito); return e.limite } }))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: () => ({}) }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: {
      resend: async () => { e.supabase.push('resend'); return { error: null } },
      resetPasswordForEmail: async (_: string, o: { redirectTo: string }) => { e.supabase.push(`reset ${o.redirectTo}`); return { error: null } },
    },
  }),
}))

import { POST as reenviar } from '../reenviar-confirmacion/route'
import { POST as recuperar } from '../recuperar/route'

const pedir = (ruta: string, cuerpo: unknown) =>
  new NextRequest(`https://www.obrasdeteatro.com${ruta}`, { method: 'POST', body: JSON.stringify(cuerpo), headers: { 'x-real-ip': '203.0.113.7' } })

beforeEach(() => { Object.assign(e, { turnstile: true, limite: 'cabe', supabase: [], ambitos: [] }) })

for (const [nombre, POST, ruta, ambito] of [
  ['reenviar confirmación', reenviar, '/api/auth/reenviar-confirmacion', 'auth-reenviar-confirmacion'],
  ['recuperar contraseña', recuperar, '/api/auth/recuperar', 'auth-recuperar'],
] as const) {
  describe(nombre, () => {
    it('con Turnstile válido y dentro del límite: pide el correo a Supabase', async () => {
      const r = await POST(pedir(ruta, { email: 'Ana@Ejemplo.es', turnstile: 'token-bueno' }))
      expect(await r.json()).toEqual({ ok: true })
      expect(e.supabase).toHaveLength(1)
      expect(e.ambitos).toEqual([ambito])
    })

    it('sin token o con token inválido: 400 y nada a Supabase ni al contador', async () => {
      for (const turnstile of [undefined, '', 'token-falso']) {
        const r = await POST(pedir(ruta, { email: 'ana@ejemplo.es', turnstile }))
        expect(r.status).toBe(400)
        expect((await r.json()).code).toBe('turnstile')
      }
      expect(e.supabase).toHaveLength(0)
      expect(e.ambitos).toHaveLength(0)
    })

    it('pasado el límite por conexión: respuesta neutra y nada a Supabase', async () => {
      e.limite = 'lleno'
      const r = await POST(pedir(ruta, { email: 'ana@ejemplo.es', turnstile: 'token-bueno' }))
      expect(await r.json()).toEqual({ ok: true })
      expect(e.supabase).toHaveLength(0)
    })

    it('si el límite no se puede comprobar, falla cerrado', async () => {
      e.limite = 'error'
      expect((await POST(pedir(ruta, { email: 'ana@ejemplo.es', turnstile: 'token-bueno' }))).status).toBe(500)
      expect(e.supabase).toHaveLength(0)
    })

    it('correo no válido: 400 antes de todo', async () => {
      expect((await POST(pedir(ruta, { email: 'no-es-correo', turnstile: 'token-bueno' }))).status).toBe(400)
      expect(e.ambitos).toHaveLength(0)
    })
  })
}

it('recuperar vuelve a /auth/callback/recovery, como antes', async () => {
  await recuperar(pedir('/api/auth/recuperar', { email: 'ana@ejemplo.es', turnstile: 'token-bueno' }))
  expect(e.supabase).toEqual(['reset https://www.obrasdeteatro.com/auth/callback/recovery'])
})
