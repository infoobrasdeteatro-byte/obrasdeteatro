import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Alta en Proscenio con los frenos antirrobots: trampa, Turnstile, 24 h por
 * dirección y 3 por hora por conexión. Lo que importa en cada caso: si se
 * guarda algo y si sale algún correo.
 */
const e = vi.hoisted(() => ({
  turnstile: true,
  cabe: true as boolean | null,
  errorLimite: null as { message: string } | null,
  existente: null as Record<string, unknown> | null,
  guardados: [] as unknown[],
  correos: [] as string[],
  llamadasLimite: [] as unknown[],
  ip: '203.0.113.7',
}))

vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-real-ip': e.ip }) }))
vi.mock('@/lib/seguridad/turnstile', () => ({ verificarTurnstile: async (token: unknown) => e.turnstile && token === 'token-bueno' }))
vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: () => ({
    rpc: async (nombre: string, args: unknown) => {
      e.llamadasLimite.push({ nombre, args })
      return { data: e.errorLimite ? null : e.cabe, error: e.errorLimite }
    },
    from: (tabla: string) => {
      if (tabla === 'boletin_config') {
        const c = { select: () => c, maybeSingle: async () => ({ data: { nombre: 'Proscenio', acceso: 'todos' } }) }
        return c
      }
      const c = {
        select: () => c, eq: () => c,
        maybeSingle: async () => ({ data: e.existente, error: null }),
        insert: async (fila: unknown) => { e.guardados.push(fila); return { error: null } },
        update: (fila: unknown) => { e.guardados.push(fila); return { eq: async () => ({ error: null }) } },
      }
      return c
    },
  }),
}))
vi.mock('@/lib/boletin/boletin', async (original) => ({
  ...(await original<typeof import('@/lib/boletin/boletin')>()),
  enviarCorreo: async (para: string) => { e.correos.push(para); return true },
}))

import { suscribirse } from '../acciones'

const form = (campos: Record<string, string>) => {
  const f = new FormData()
  for (const [k, v] of Object.entries({ email: 'ana@ejemplo.es', consentimiento: 'on', origen: 'pie', turnstile: 'token-bueno', ...campos })) f.set(k, v)
  return f
}
const NEUTRO = 'Te hemos enviado un correo para confirmar la suscripción. Revisa tu bandeja de entrada (y la carpeta de spam).'

beforeEach(() => {
  Object.assign(e, { turnstile: true, cabe: true, errorLimite: null, existente: null, guardados: [], correos: [], llamadasLimite: [], ip: '203.0.113.7' })
  vi.stubEnv('SUGERENCIAS_IP_SECRET', 'secreto-de-prueba')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('suscribirse a Proscenio', () => {
  it('alta normal: Turnstile válido y dentro de los límites → guarda y envía la confirmación', async () => {
    expect(await suscribirse(null, form({}))).toEqual({ ok: true, mensaje: NEUTRO })
    expect(e.guardados).toHaveLength(1)
    expect(e.correos).toEqual(['ana@ejemplo.es'])
    const [llamada] = e.llamadasLimite as { nombre: string; args: { p_ip_hash: string; p_maximo: number } }[]
    expect(llamada.nombre).toBe('boletin_registrar_alta_ip')
    expect(llamada.args.p_maximo).toBe(3)
    expect(llamada.args.p_ip_hash).toMatch(/^[0-9a-f]{64}$/)
    expect(llamada.args.p_ip_hash).not.toContain('203.0.113.7')
  })

  it('sin token de Turnstile, o inválido: error y nada guardado ni enviado', async () => {
    for (const token of ['', 'token-falso']) {
      const r = await suscribirse(null, form({ turnstile: token }))
      expect(r?.ok).toBe(false)
      expect(r?.mensaje).toContain('robot')
    }
    e.turnstile = false
    expect((await suscribirse(null, form({})))?.ok).toBe(false)
    expect(e.guardados).toHaveLength(0)
    expect(e.correos).toHaveLength(0)
    expect(e.llamadasLimite).toHaveLength(0)
  })

  it('más de 3 por hora desde la misma conexión: mensaje neutro, nada guardado ni enviado', async () => {
    e.cabe = false
    expect(await suscribirse(null, form({}))).toEqual({ ok: true, mensaje: NEUTRO })
    expect(e.guardados).toHaveLength(0)
    expect(e.correos).toHaveLength(0)
  })

  it('misma dirección en menos de 24 h: mensaje neutro, sin reenvío', async () => {
    e.existente = { id: 's-1', estado: 'pendiente', confirmacion_enviada_at: new Date(Date.now() - 23 * 3600_000).toISOString() }
    expect(await suscribirse(null, form({}))).toEqual({ ok: true, mensaje: NEUTRO })
    expect(e.correos).toHaveLength(0)
    e.existente = { id: 's-1', estado: 'pendiente', confirmacion_enviada_at: new Date(Date.now() - 25 * 3600_000).toISOString() }
    await suscribirse(null, form({}))
    expect(e.correos).toEqual(['ana@ejemplo.es'])
  })

  it('el campo trampa sigue igual: éxito aparente y nada más (ni siquiera Turnstile)', async () => {
    expect(await suscribirse(null, form({ web: 'https://spam.example' }))).toEqual({ ok: true, mensaje: NEUTRO })
    expect(e.guardados).toHaveLength(0)
    expect(e.correos).toHaveLength(0)
  })

  it('si el límite no se puede comprobar (p. ej., migración sin aplicar), falla cerrado', async () => {
    e.errorLimite = { message: 'function public.boletin_registrar_alta_ip does not exist' }
    const r = await suscribirse(null, form({}))
    expect(r?.ok).toBe(false)
    expect(e.guardados).toHaveLength(0)
    expect(e.correos).toHaveLength(0)
  })
})
