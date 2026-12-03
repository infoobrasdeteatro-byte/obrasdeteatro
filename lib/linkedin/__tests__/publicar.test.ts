import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { leerEstado, publicarAprobadas, publicarEnMake } from '../publicar'
import { PREFIJO_SIN_CONFIRMAR } from '../publicaciones'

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

// Respuestas tal como las documenta Make (developers.make.com):
// · «Run a scenario» con responsive: true → { executionId, status } (status 1/2/3).
// · «Get scenario execution details» → { status: 'RUNNING' | 'SUCCESS' | 'WARNING' | 'ERROR' | 'PAUSED', outputs, error }.
const URN = 'urn:li:activity:7534266547108954112'
const ENLACE = `https://www.linkedin.com/feed/update/${URN}/`

describe('leerEstado', () => {
  it.each([
    [1, 'ok'], ['1', 'ok'], ['SUCCESS', 'ok'], ['success', 'ok'],
    [2, 'aviso'], ['WARNING', 'aviso'],
    [3, 'error'], ['ERROR', 'error'],
    ['RUNNING', null], ['PAUSED', null], [undefined, null], [null, null],
  ])('%s → %s', (valor, esperado) => expect(leerEstado(valor)).toBe(esperado))
})

describe('publicarEnMake', () => {
  let errores: ReturnType<typeof vi.spyOn>
  beforeEach(() => { errores = vi.spyOn(console, 'error').mockImplementation(() => {}) })
  afterEach(() => errores.mockRestore())

  it('el caso de Teatros del Canal: «ejecutar» sin status y detalle con SUCCESS en texto → publicada con su urn', async () => {
    const { f, llamadas } = fetchFalso({
      '/scenarios/8098311/run': json({ executionId: 'c6775f19' }),
      '/scenarios/8098311/executions/c6775f19': json({ status: 'SUCCESS', outputs: { urn: URN } }),
    })
    const r = await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })
    expect(r).toEqual({ ok: true, ejecucion: 'c6775f19', enlace: ENLACE, aviso: null })
    expect(llamadas[0].url).toBe(`${MAKE}/scenarios/8098311/run`)
    expect(JSON.parse(String(llamadas[0].init?.body))).toEqual({ responsive: true, data: { texto: 'Hola LinkedIn', imagen_url: P.imagen_url, texto_alternativo: 'Alt' } })
    expect((llamadas[0].init?.headers as Record<string, string>).Authorization).toBe('Token t')
  })

  it.each([[1], ['1']])('«ejecutar» con status %j confirma; el urn sale del detalle', async status => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e1', status }), '/executions/e1': json({ status: 'SUCCESS', outputs: { urn: URN } }) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })).toEqual({ ok: true, ejecucion: 'e1', enlace: ENLACE, aviso: null })
  })

  it('confirmada por «ejecutar» aunque el detalle falle: publicada sin enlace, y queda en el log', async () => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e1', status: 1 }), '/executions/e1': json({ message: 'Not found' }, 404) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })).toEqual({ ok: true, ejecucion: 'e1', enlace: null, aviso: null })
    expect(String(errores.mock.calls[0][0])).toMatch(/sin urn.*HTTP 404/)
  })

  it('RUNNING y luego SUCCESS: vuelve a preguntar hasta saberlo', async () => {
    let n = 0
    const { f } = fetchFalso({
      '/run': json({ executionId: 'e2' }),
      '/executions/e2': () => json(++n < 2 ? { status: 'RUNNING' } : { status: 'SUCCESS', outputs: { urn: URN } })(),
    })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })).toMatchObject({ ok: true, enlace: ENLACE })
    expect(n).toBe(2)
  })

  it('WARNING: publicada, con el aviso', async () => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e3', status: 2 }), '/executions/e3': json({ status: 'WARNING', outputs: { urn: URN }, error: { name: 'Warn', message: 'Imagen recortada' } }) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })).toEqual({ ok: true, ejecucion: 'e3', enlace: ENLACE, aviso: 'Make terminó con avisos: Imagen recortada' })
  })

  it('ERROR en el detalle: error con el mensaje de Make; no es «sin confirmar»', async () => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e4' }), '/executions/e4': json({ status: 'ERROR', error: { name: 'DataError', message: 'Invalid access token' } }) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas }))
      .toEqual({ ok: false, ejecucion: 'e4', error: 'El escenario de Make falló: Invalid access token', sinConfirmar: false })
  })

  it('«ejecutar» con status 3: error sin preguntar más', async () => {
    const { f, llamadas } = fetchFalso({ '/run': json({ executionId: 'e5', status: 3 }) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })).toMatchObject({ ok: false, sinConfirmar: false })
    expect(llamadas).toHaveLength(1)
  })

  it('si sigue RUNNING o PAUSED: «sin confirmar», con el estado y el HTTP en el log', async () => {
    const { f } = fetchFalso({ '/run': json({ executionId: 'e6' }), '/executions/e6': json({ status: 'PAUSED' }) })
    const r = await publicarEnMake(P, { token: 't', fetcher: f, ...sinEsperas })
    expect(r).toMatchObject({ ok: false, ejecucion: 'e6', sinConfirmar: true })
    if (!r.ok) expect(r.error.startsWith(PREFIJO_SIN_CONFIRMAR)).toBe(true)
    expect(String(errores.mock.calls[0][0])).toMatch(/e6.*HTTP 200.*"PAUSED"/)
  })

  it('sin clave no llama a nada', async () => {
    const { f, llamadas } = fetchFalso({})
    expect(await publicarEnMake(P, { token: '', fetcher: f })).toMatchObject({ ok: false, error: 'Falta MAKE_API_TOKEN.', sinConfirmar: false })
    expect(llamadas).toHaveLength(0)
  })

  it('403: no se lanzó nada y se explica el permiso', async () => {
    const { f } = fetchFalso({ '/run': json({ message: 'Forbidden' }, 403) })
    const r = await publicarEnMake(P, { token: 't', fetcher: f })
    expect(r).toMatchObject({ ok: false, sinConfirmar: false })
    if (!r.ok) expect(r.error).toMatch(/scenarios:run/)
  })

  it('5xx o tiempo agotado al ejecutar: «sin confirmar» (Make pudo haberlo lanzado)', async () => {
    const { f } = fetchFalso({ '/run': json({}, 502) })
    expect(await publicarEnMake(P, { token: 't', fetcher: f })).toMatchObject({ ok: false, sinConfirmar: true })
    const lento = (async () => { throw Object.assign(new Error('timeout'), { name: 'TimeoutError' }) }) as unknown as typeof fetch
    const r = await publicarEnMake(P, { token: 't', fetcher: lento })
    expect(r).toMatchObject({ ok: false, sinConfirmar: true })
    if (!r.ok) expect(r.error).toMatch(/^Sin confirmar: Make no respondió a tiempo/)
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
    const { f } = fetchFalso({ '/run': json({ executionId: 'e1', status: 1 }), '/executions/e1': json({ status: 'SUCCESS', outputs: { urn: 'urn:li:share:9' } }) })
    const r = await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, ...sinEsperas })
    expect(r).toEqual({ publicadas: 1, errores: [], aviso: null })
    expect(filas[0]).toMatchObject({ estado: 'publicada', intentos: 1, make_ejecucion: 'e1', publicacion_url: 'https://www.linkedin.com/feed/update/urn:li:share:9/' })
    expect(filas[1].estado).toBe('aprobada')
    expect(filas[2].estado).toBe('pendiente')
  })

  it('si falla: estado error y aviso por correo a hola@', async () => {
    const filas = [fila({})]
    const { f, llamadas } = fetchFalso({ '/run': json({ executionId: 'e7', status: 3 }), '/executions/e7': json({ status: 'ERROR' }), 'api.resend.com': json({ id: 'm1' }) })
    const r = await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, ...sinEsperas })
    expect(r.publicadas).toBe(0)
    expect(r.errores).toHaveLength(1)
    expect(filas[0]).toMatchObject({ estado: 'error', error: 'El escenario de Make falló.', make_ejecucion: 'e7' })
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
    const { f } = fetchFalso({ '/run': json({ executionId: 'e9', status: 1 }), '/executions/e9': json({ status: 'SUCCESS', outputs: { urn: URN } }) })
    const r = await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, soloId: 'p9', ...sinEsperas })
    expect(r.publicadas).toBe(1)
    expect(filas.map(x => x.estado)).toEqual(['publicada', 'aprobada'])
  })

  it('sin confirmar: queda en error con el prefijo, para que el panel avise del riesgo de duplicado', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const filas = [fila({})]
    const { f } = fetchFalso({ '/run': json({ executionId: 'e8' }), '/executions/e8': json({ status: 'RUNNING' }), 'api.resend.com': json({ id: 'm2' }) })
    await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, ...sinEsperas })
    expect(filas[0].estado).toBe('error')
    expect(String(filas[0].error).startsWith(PREFIJO_SIN_CONFIRMAR)).toBe(true)
  })

  it('con avisos de Make: publicada y el aviso guardado', async () => {
    const filas = [fila({})]
    const { f } = fetchFalso({ '/run': json({ executionId: 'e10', status: 2 }), '/executions/e10': json({ status: 'WARNING', outputs: { urn: URN } }) })
    await publicarAprobadas(baseFalsa(filas), MARTES, { token: 't', fetcher: f, ...sinEsperas })
    expect(filas[0]).toMatchObject({ estado: 'publicada', publicacion_url: ENLACE, error: 'Make terminó con avisos.' })
  })
})
