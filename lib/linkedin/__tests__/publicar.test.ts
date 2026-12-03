import { describe, it, expect, beforeEach, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { publicarAprobadas, publicarEnMake } from '../publicar'

const MAKE = 'https://eu1.make.com/api/v2'
const sinEsperas = { esperar: async () => {} }
const P = { texto: 'Hola LinkedIn', imagen_url: 'https://www.obrasdeteatro.com/a.png', texto_alternativo: 'Alt' }

type Llamada = { url: string; init?: RequestInit }
function fetchFalso(respuestas: Record<string, () => Response>) {
  const llamadas: Llamada[] = []
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    llamadas.push({ url: u, init })
    const clave = Object.keys(respuestas).find(k => u.includes(k))
    if (!clave) throw new Error(`URL inesperada: ${u}`)
    return respuestas[clave]()
  })
  return { f: f as unknown as typeof fetch, llamadas }
}
const json = (cuerpo: unknown, status = 200) => () => new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } })

describe('publicarEnMake', () => {
  it('lanza el escenario con los datos, confirma la ejecución y devuelve el enlace', async () => {
    const { f, llamadas } = fetchFalso({
      '/scenarios/8098311/run': json({ executionId: 'e1', outputs: { urn: 'urn:li:share:123' } }),
      '/scenarios/8098311/executions/e1': json({ status: 1, displayStatus: 'SUCCESS' }),
    })
    const r = await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })
    expect(r).toEqual({ ok: true, ejecucion: 'e1', enlace: 'https://www.linkedin.com/feed/update/urn:li:share:123/' })
    expect(llamadas[0].url).toBe(`${MAKE}/scenarios/8098311/run`)
    expect(JSON.parse(String(llamadas[0].init?.body))).toEqual({ responsive: true, data: { texto: 'Hola LinkedIn', imagen_url: P.imagen_url, texto_alternativo: 'Alt' } })
    expect((llamadas[0].init?.headers as Record<string, string>).Authorization).toBe('Token t')
  })

  it('sin clave no llama a nada', async () => {
    const { f, llamadas } = fetchFalso({})
    expect(await publicarEnMake(P, { token: '', fetcher: f })).toMatchObject({ ok: false, error: 'Falta MAKE_API_TOKEN.' })
    expect(llamadas).toHaveLength(0)
  })

  it('403: explica que a la clave le falta el permiso', async () => {
    const { f } = fetchFalso({ '/run': json({ message: 'Forbidden' }, 403) })
    const r = await publicarEnMake(P, { token: 't', fetcher: f })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/scenarios:run/)
  })

  it('si la ejecución falla en Make, error con su mensaje', async () => {
    const { f } = fetchFalso({
      '/run': json({ executionId: 'e2' }),
      '/executions/e2': json({ status: 3, displayStatus: 'ERROR', error: { message: 'Invalid access token' } }),
    })
    const r = await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })
    expect(r).toEqual({ ok: false, ejecucion: 'e2', error: 'El escenario de Make falló: Invalid access token' })
  })

  it('si no se puede confirmar, error que pide comprobar LinkedIn antes de reintentar', async () => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e3' }), '/executions/e3': json({ displayStatus: 'RUNNING' }) })
    const r = await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/comprueba en LinkedIn/)
  })

  it('confirmada sin salidas: publicada sin enlace', async () => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e4' }), '/executions/e4': json({ status: 1 }) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })).toEqual({ ok: true, ejecucion: 'e4', enlace: null })
  })
})

// ── publicarAprobadas con una base falsa ────────────────────────────────────

type Fila = Record<string, unknown> & { id: string; estado: string; fecha_prevista: string }

function baseFalsa(filas: Fila[]) {
  const tabla = filas
  const cliente = {
    from: () => {
      const filtros: ((f: Fila) => boolean)[] = []
      let cambios: Record<string, unknown> | null = null
      const q = {
        select: () => q,
        update: (c: Record<string, unknown>) => { cambios = c; return q },
        eq: (col: string, v: unknown) => { filtros.push(f => f[col] === v); return q },
        lte: (col: string, v: string) => { filtros.push(f => String(f[col]) <= v); return q },
        order: () => q,
        limit: () => q,
        then: (resolver: (r: { data: Fila[]; error: null }) => unknown) => {
          const elegidas = tabla.filter(f => filtros.every(p => p(f)))
          if (cambios) for (const f of elegidas) Object.assign(f, cambios)
          return Promise.resolve({ data: elegidas.map(f => ({ ...f })), error: null }).then(resolver)
        },
      }
      return q
    },
  }
  return cliente as unknown as SupabaseClient
}

const fila = (over: Partial<Fila>): Fila => ({
  id: 'p1', tipo: 'convocatoria', titulo: 'Premio X', texto: 'Texto', imagen_url: null, texto_alternativo: null,
  fecha_prevista: '2026-12-08', estado: 'aprobada', intentos: 0, ...over,
})

describe('publicarAprobadas', () => {
  const MARTES = new Date('2026-12-08T09:30:00Z')
  beforeEach(() => { process.env.RESEND_API_KEY = 'r' })

  it('publica solo lo aprobado con fecha llegada y guarda el resultado', async () => {
    const filas = [fila({}), fila({ id: 'p2', fecha_prevista: '2026-12-10' }), fila({ id: 'p3', estado: 'pendiente' })]
    const { f } = fetchFalso({ '/run': json({ executionId: 'e1', outputs: { urn: 'urn:li:share:9' } }), '/executions/e1': json({ status: 1 }) })
    const r = await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, ...sinEsperas })
    expect(r).toEqual({ publicadas: 1, errores: [], aviso: null })
    expect(filas[0]).toMatchObject({ estado: 'publicada', intentos: 1, make_ejecucion: 'e1', publicacion_url: 'https://www.linkedin.com/feed/update/urn:li:share:9/' })
    expect(filas[1].estado).toBe('aprobada')
    expect(filas[2].estado).toBe('pendiente')
  })

  it('si falla: estado error y aviso por correo a hola@', async () => {
    const filas = [fila({})]
    const { f, llamadas } = fetchFalso({ '/run': json({}, 500), 'api.resend.com': json({ id: 'm1' }) })
    const r = await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, ...sinEsperas })
    expect(r.publicadas).toBe(0)
    expect(r.errores).toHaveLength(1)
    expect(filas[0]).toMatchObject({ estado: 'error', error: 'Make respondió 500.' })
    const correo = llamadas.find(l => l.url.includes('resend'))
    expect(JSON.parse(String(correo?.init?.body))).toMatchObject({ to: 'hola@obrasdeteatro.com', subject: 'LinkedIn: no se pudo publicar' })
  })

  it('una ya reservada por otra ejecución no se publica dos veces', async () => {
    const filas = [fila({ estado: 'publicando' })]
    const { f, llamadas } = fetchFalso({})
    expect((await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f })).publicadas).toBe(0)
    expect(llamadas).toHaveLength(0)
  })

  it('«Publicar ahora»: solo esa, aunque su fecha no haya llegado', async () => {
    const filas = [fila({ id: 'p9', fecha_prevista: '2026-12-31' }), fila({})]
    const { f } = fetchFalso({ '/run': json({ executionId: 'e9' }), '/executions/e9': json({ status: 1 }) })
    const r = await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, soloId: 'p9', ...sinEsperas })
    expect(r.publicadas).toBe(1)
    expect(filas.map(x => x.estado)).toEqual(['publicada', 'aprobada'])
  })
})
