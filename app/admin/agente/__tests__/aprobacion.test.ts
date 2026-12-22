import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { baseFalsa, type Operacion } from '@/lib/agente/__tests__/falso'

/** Aprobar, rechazar y ejecutar: solo con la sesión de administración. */

type Falsa = ReturnType<typeof import('@/lib/agente/__tests__/falso').baseFalsa>

const estado = vi.hoisted(() => ({ usuario: null as string | null, rol: 'admin', sesion: null as unknown as Falsa, servicio: null as unknown as Falsa }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (f: unknown) => f }))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    ...estado.sesion.cliente,
    auth: { getUser: async () => ({ data: { user: estado.usuario ? { id: estado.usuario } : null } }) },
  }),
}))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: () => estado.servicio.cliente }))

import { aprobarPropuesta, crearLlave, rechazarPropuesta, revocarLlave } from '../acciones'
import { ejecutarAccion } from '../ejecutar'

const U = '00000000-0000-4000-8000-000000000001'
const red = vi.fn()

function montar(propuesta: { tipo_accion: string; payload: Record<string, unknown> } | null) {
  estado.sesion = baseFalsa((op: Operacion) => {
    if (op.tabla === 'profile_roles') return { data: [{ role: estado.rol }] }
    if (op.accion === 'update') return { data: [{ id: U }] }
    return undefined
  })
  estado.servicio = baseFalsa((op: Operacion) => {
    if (op.tabla === 'agente_propuestas' && op.accion === 'update') return { data: propuesta ? [{ ...propuesta }] : [] }
    return undefined
  })
}
const ctx = () => ({ sesion: estado.sesion.cliente, servicio: estado.servicio.cliente, adminId: U, propuestaId: U })
const todas = () => [...estado.sesion.escrituras(), ...estado.servicio.escrituras()]

beforeEach(() => {
  estado.usuario = U
  estado.rol = 'admin'
  red.mockReset()
  red.mockResolvedValue(new Response(JSON.stringify({ id: 're_1' }), { status: 200 }))
  vi.stubGlobal('fetch', red)
  vi.stubEnv('RESEND_API_KEY', 're_test')
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('sin sesión de administración', () => {
  it.each([['sin sesión', null, 'admin'], ['moderación', U, 'moderator']])('%s: ni aprueba, ni rechaza, ni toca llaves', async (_n, usuario, rol) => {
    estado.usuario = usuario
    estado.rol = rol
    montar({ tipo_accion: 'aprobar_casting', payload: { id: U } })
    expect((await aprobarPropuesta(U)).ok).toBe(false)
    expect((await rechazarPropuesta(U, 'no')).ok).toBe(false)
    expect(await crearLlave('x')).toHaveProperty('error')
    expect((await revocarLlave(U)).ok).toBe(false)
    expect(todas()).toEqual([])
  })
})

describe('con administración', () => {
  it('aprobar ejecuta con la sesión y deja la propuesta ejecutada', async () => {
    montar({ tipo_accion: 'aprobar_casting', payload: { id: U } })
    expect((await aprobarPropuesta(U)).ok).toBe(true)
    expect(estado.sesion.escrituras()).toMatchObject([{ tabla: 'castings', valores: { estado: 'publicado' } }])
    expect(estado.servicio.escrituras().at(-1)?.valores).toMatchObject({ estado: 'ejecutada' })
  })

  it('una propuesta ya resuelta no se ejecuta otra vez', async () => {
    montar(null)
    expect((await aprobarPropuesta(U)).ok).toBe(false)
    expect(estado.sesion.escrituras()).toEqual([])
    expect(red).not.toHaveBeenCalled()
  })

  it('lo editado se vuelve a validar y, si falla, queda «fallida»', async () => {
    montar({ tipo_accion: 'aprobar_casting', payload: { id: U } })
    const r = await aprobarPropuesta(U, { id: U, plan: 'destacado' })
    expect(r).toMatchObject({ ok: false, texto: 'Parámetro no admitido: plan.' })
    expect(estado.sesion.escrituras()).toEqual([])
    expect(estado.servicio.escrituras().at(-1)?.valores).toMatchObject({ estado: 'fallida' })
  })

  it('rechazar exige nota', async () => {
    montar({ tipo_accion: 'aprobar_casting', payload: { id: U } })
    expect((await rechazarPropuesta(U, '  ')).ok).toBe(false)
    expect(todas()).toEqual([])
    expect((await rechazarPropuesta(U, 'No encaja')).ok).toBe(true)
  })

  it('lo bloqueado no tiene ejecutor aunque alguien lo meta en la tabla', async () => {
    montar(null)
    for (const tipo of ['eliminar_correos', 'quitar_regla', 'boletin_config', 'cambiar_rol', 'toString', '__proto__']) {
      expect(await ejecutarAccion(tipo, { id: U }, ctx())).toEqual({ ok: false, texto: 'Acción no permitida para el agente.' })
    }
    expect(todas()).toEqual([])
    expect(red).not.toHaveBeenCalled()
  })

  it('el correo aprobado sale de hola@ una vez y deja copia', async () => {
    montar(null)
    const r = await ejecutarAccion('enviar_correo', { destinatario: 'ana@teatro.es', asunto: 'Hola', cuerpo: 'Texto' }, ctx())
    expect(r.ok, r.texto).toBe(true)
    const enviado = JSON.parse(red.mock.calls[0][1].body)
    expect(enviado.from).toContain('<hola@obrasdeteatro.com>')
    expect(red.mock.calls[0][1].headers['Idempotency-Key']).toBe(`agente-${U}`)
    expect(estado.servicio.escrituras()).toMatchObject([{ tabla: 'correos_enviados', accion: 'insert' }])
  })

  it('sin el identificador del correo original no responde', async () => {
    montar(null)
    estado.sesion = baseFalsa(() => ({ data: { resend_email_id: 'in_1' } }))
    red.mockResolvedValue(new Response(JSON.stringify({ id: 'in_1', headers: {} }), { status: 200 }))
    const r = await ejecutarAccion('responder_correo', { correo_id: U, destinatario: 'ana@teatro.es', asunto: 'Re: Hola', cuerpo: 'Texto' }, ctx())
    expect(r.ok).toBe(false)
    expect(red).toHaveBeenCalledTimes(1) // solo la lectura
  })

  it('una preinvitación de WhatsApp no envía nada: da el enlace', async () => {
    montar(null)
    const r = await ejecutarAccion('preinvitacion', { distintivo: 'embajador', canal: 'whatsapp', nombre: 'Ana', contacto: '+34600000000', cuerpo: 'Hola' }, ctx())
    expect(r.texto).toContain('https://wa.me/34600000000')
    expect(red).not.toHaveBeenCalled()
  })

  describe('convocatorias «plazo por confirmar»', () => {
    const fila = (deadline: string | null) => ({ origen: 'redaccion', deadline, title: 'Festival', description: 'Texto', category: 'festival', pais_code: 'MX', ciudad: null })
    const montarCall = (deadline: string | null) => {
      montar(null)
      estado.sesion = baseFalsa((op: Operacion) => {
        if (op.tabla === 'calls' && op.accion === 'select') return { data: fila(deadline) }
        if (op.accion === 'update') return { data: [{ id: U }] }
        return undefined
      })
    }

    it('aprobar una sin fecha límite: falla y no escribe nada', async () => {
      montarCall(null)
      const r = await ejecutarAccion('aprobar_convocatoria', { id: U }, ctx())
      expect(r.ok).toBe(false)
      expect(r.texto).toMatch(/plazo por confirmar/)
      expect(estado.sesion.escrituras()).toEqual([])
    })

    it('aprobar una con fecha sigue funcionando', async () => {
      montarCall('2099-12-31T22:59:59Z')
      expect((await ejecutarAccion('aprobar_convocatoria', { id: U }, ctx())).ok).toBe(true)
      expect(estado.sesion.escrituras()).toMatchObject([{ tabla: 'calls', valores: { estado: 'publicado' } }])
    })

    it('proponer_editar_convocatoria fija la fecha límite y no cambia el estado', async () => {
      montarCall(null)
      const r = await ejecutarAccion('editar_convocatoria', { id: U, fecha_limite: '2099-12-31' }, ctx())
      expect(r.ok, r.texto).toBe(true)
      const w = estado.sesion.escrituras()
      expect(w).toHaveLength(1)
      expect(w[0].valores).toMatchObject({ deadline: '2099-12-31T23:59:59+01:00' })
      expect(w[0].valores).not.toHaveProperty('estado')
    })

    it('editar otros campos de una sin fecha la deja sin fecha (no inventa una)', async () => {
      montarCall(null)
      const r = await ejecutarAccion('editar_convocatoria', { id: U, title: 'Festival 2027' }, ctx())
      expect(r.ok, r.texto).toBe(true)
      expect(estado.sesion.escrituras()[0].valores).toMatchObject({ title: 'Festival 2027', deadline: null })
    })

    it('una fecha pasada se rechaza', async () => {
      montarCall(null)
      expect((await ejecutarAccion('editar_convocatoria', { id: U, fecha_limite: '2020-01-01' }, ctx())).ok).toBe(false)
      expect(estado.sesion.escrituras()).toEqual([])
    })
  })
})
