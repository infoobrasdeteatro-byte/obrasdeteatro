import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const e = vi.hoisted(() => ({ clientes: 0, filas: [] as unknown[] }))
vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: () => {
    e.clientes++
    return { from: () => ({ upsert: async (fila: unknown) => { e.filas.push(fila); return { error: null } } }) }
  },
}))

import { POST } from '../route'
import { crearTokenBajaCorreo } from '@/lib/correo/bajas'

const P = '00000000-0000-4000-8000-0000000000aa'
const pedir = (t: string) => new NextRequest(`https://www.obrasdeteatro.com/api/correo/baja?t=${encodeURIComponent(t)}`, { method: 'POST' })

beforeEach(() => { e.clientes = 0; e.filas = []; vi.stubEnv('BAJAS_CORREO_SECRET', 's') })

describe('POST /api/correo/baja (baja de un clic)', () => {
  it('token válido: apunta la baja de ese tipo', async () => {
    const r = await POST(pedir(crearTokenBajaCorreo(P, 'perfil_incompleto')!))
    expect(await r.json()).toEqual({ baja: true, tipo: 'perfil_incompleto' })
    expect(e.filas).toEqual([{ profile_id: P, tipo: 'perfil_incompleto' }])
  })

  it('token falso: 400 sin tocar la base', async () => {
    const r = await POST(pedir('falso.token'))
    expect(r.status).toBe(400)
    expect(e.clientes).toBe(0)
  })
})
