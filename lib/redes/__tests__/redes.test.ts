import { describe, expect, it } from 'vitest'
import { baseFalsa, type Operacion } from '@/lib/agente/__tests__/falso'
import { comprobarMedio } from '../medios'
import { publicarBorrador } from '../publicar'
import {
  enlaceDeSalidas, esEnlaceDeLaRed, filaBorrador, formatearFechaMadrid, proporcionInstagramValida, urlIntentPost, validarBorrador, PREFIJO_SIN_CONFIRMAR, type Borrador,
} from '../publicaciones'

const IG: Borrador = { red: 'instagram', formato: 'imagen', titulo: 'Convocatoria Chile', texto: 'Abierta la convocatoria. #teatro', imagen_url: 'https://x.org/a.jpg' }

describe('validarBorrador', () => {
  it('acepta un borrador correcto de cada red', () => {
    expect(validarBorrador(IG)).toBeNull()
    expect(validarBorrador({ ...IG, red: 'facebook', formato: 'reel', imagen_url: null, video_url: 'https://x.org/v.mp4' })).toBeNull()
    expect(validarBorrador({ red: 'threads', formato: 'texto', titulo: 't', texto: 'hola' })).toBeNull()
    expect(validarBorrador({ red: 'whatsapp', formato: 'imagen', titulo: 't', texto: 'hola', imagen_url: 'https://x.org/a.png' })).toBeNull()
  })
  it('rechaza formatos que la red no tiene, medios que faltan y direcciones no https', () => {
    expect(validarBorrador({ ...IG, formato: 'texto' })).toContain('Instagram')
    expect(validarBorrador({ ...IG, red: 'tiktok' })).toContain('red')
    expect(validarBorrador({ ...IG, imagen_url: '' })).toContain('imagen')
    expect(validarBorrador({ ...IG, formato: 'reel', video_url: '' })).toContain('vídeo')
    expect(validarBorrador({ ...IG, imagen_url: 'http://x.org/a.jpg' })).toContain('https')
    expect(validarBorrador({ ...IG, titulo: ' ' })).toContain('título')
  })
  it('respeta los límites de Instagram y de Threads', () => {
    expect(validarBorrador({ ...IG, texto: 'a'.repeat(2201) })).toContain('2200')
    expect(validarBorrador({ ...IG, texto: Array.from({ length: 31 }, (_, i) => `#t${i}`).join(' ') })).toContain('30 hashtags')
    expect(validarBorrador({ ...IG, texto: Array.from({ length: 21 }, (_, i) => `@u${i}`).join(' ') })).toContain('20 menciones')
    expect(validarBorrador({ red: 'threads', formato: 'texto', titulo: 't', texto: 'a'.repeat(501) })).toContain('500')
    expect(validarBorrador({ ...IG, red: 'facebook', texto: 'a'.repeat(2500) })).toBeNull()
    expect(validarBorrador({ red: 'x', formato: 'texto', titulo: 't', texto: 'a'.repeat(280) })).toBeNull()
    expect(validarBorrador({ red: 'x', formato: 'texto', titulo: 't', texto: 'a'.repeat(281) })).toContain('280')
    expect(validarBorrador({ red: 'x', formato: 'reel', titulo: 't', texto: 'hola', video_url: 'https://x.org/v.mp4' })).toContain('X')
  })
  it('la fila guarda solo el medio del formato', () => {
    expect(filaBorrador({ ...IG, video_url: 'https://x.org/v.mp4', enlace_url: '' })).toMatchObject({ imagen_url: 'https://x.org/a.jpg', video_url: null, enlace_url: null })
    expect(filaBorrador({ red: 'threads', formato: 'texto', titulo: 't', texto: ' hola ', imagen_url: 'https://x.org/a.jpg' })).toMatchObject({ texto: 'hola', imagen_url: null })
  })
})

describe('proporción de Instagram', () => {
  it('entre 4:5 y 1,91:1', () => {
    expect(proporcionInstagramValida(1080, 1350)).toBe(true)
    expect(proporcionInstagramValida(1080, 1080)).toBe(true)
    expect(proporcionInstagramValida(1910, 1000)).toBe(true)
    expect(proporcionInstagramValida(1080, 1920)).toBe(false)
    expect(proporcionInstagramValida(3000, 1000)).toBe(false)
    expect(proporcionInstagramValida(0, 100)).toBe(false)
  })
})

describe('enlaces', () => {
  it('enlace final del escenario y enlaces pegados a mano', () => {
    expect(enlaceDeSalidas({ enlace: 'https://www.instagram.com/p/abc/' })).toBe('https://www.instagram.com/p/abc/')
    expect(enlaceDeSalidas({ enlace: 'nada' })).toBeNull()
    expect(esEnlaceDeLaRed('instagram', 'https://www.instagram.com/p/abc/')).toBe(true)
    expect(esEnlaceDeLaRed('instagram', 'https://evil.com/instagram.com')).toBe(false)
    expect(esEnlaceDeLaRed('threads', 'https://www.threads.net/@obrasdeteatro_/post/1')).toBe(true)
    expect(esEnlaceDeLaRed('facebook', 'https://m.facebook.com/story.php?id=1')).toBe(true)
    expect(esEnlaceDeLaRed('x', 'https://x.com/obrasdereatro/status/1')).toBe(true)
    expect(esEnlaceDeLaRed('x', 'https://twitter.com/obrasdereatro/status/1')).toBe(true)
  })

  it('codifica el texto completo para los editores de Threads y X', () => {
    const texto = '¡Hola & teatro! 🎭\n#Estreno'
    const textoCodificado = '%C2%A1Hola%20%26%20teatro!%20%F0%9F%8E%AD%0A%23Estreno'

    expect(urlIntentPost('threads', texto)).toBe(`https://www.threads.net/intent/post?text=${textoCodificado}`)
    expect(urlIntentPost('x', texto)).toBe(`https://x.com/intent/post?text=${textoCodificado}`)
  })
})

describe('formatearFechaMadrid', () => {
  it('muestra día y hora de Madrid en formato dd/mm/aaaa hh:mm', () => {
    expect(formatearFechaMadrid('2026-01-15T12:05:00.000Z')).toBe('15/01/2026 13:05')
    expect(formatearFechaMadrid('2026-07-15T12:05:00.000Z')).toBe('15/07/2026 14:05')
  })

  it('cambia de día y de año con la hora de Madrid, no con la UTC', () => {
    expect(formatearFechaMadrid('2026-12-31T23:30:00.000Z')).toBe('01/01/2027 00:30')
  })
})

const respuesta = (tipo: string, tamano = 1000, status = 200) =>
  new Response(null, { status, headers: { 'content-type': tipo, 'content-length': String(tamano) } })

describe('comprobarMedio', () => {
  it('Instagram solo JPEG de hasta 8 MB', async () => {
    expect(await comprobarMedio('instagram', 'imagen', 'https://x.org/a.jpg', async () => respuesta('image/jpeg'))).toBeNull()
    expect(await comprobarMedio('instagram', 'imagen', 'https://x.org/a.png', async () => respuesta('image/png'))).toContain('JPEG')
    expect(await comprobarMedio('facebook', 'imagen', 'https://x.org/a.png', async () => respuesta('image/png'))).toBeNull()
    expect(await comprobarMedio('instagram', 'imagen', 'https://x.org/a.jpg', async () => respuesta('image/jpeg', 9 * 1024 * 1024))).toContain('8 MB')
    expect(await comprobarMedio('instagram', 'imagen', 'https://x.org/a.jpg', async () => respuesta('text/html'))).toContain('no es una imagen')
    expect(await comprobarMedio('instagram', 'imagen', 'https://x.org/a.jpg', async () => respuesta('image/jpeg', 1, 404))).toContain('404')
  })
  it('reel en MP4 o MOV; si HEAD no se admite, prueba con GET', async () => {
    let llamadas = 0
    const f = (async (_u: string, i?: RequestInit) => { llamadas++; return i?.method === 'HEAD' ? respuesta('', 0, 405) : new Response(null, { status: 206, headers: { 'content-type': 'video/mp4', 'content-range': 'bytes 0-0/5000' } }) }) as typeof fetch
    expect(await comprobarMedio('instagram', 'reel', 'https://x.org/v.mp4', f)).toBeNull()
    expect(llamadas).toBe(2)
    expect(await comprobarMedio('instagram', 'reel', 'https://x.org/v.webm', async () => respuesta('video/webm'))).toContain('MP4')
  })
})

describe('publicarBorrador', () => {
  const U = '11111111-1111-4111-8111-111111111111'
  const FILA = { id: U, red: 'instagram', formato: 'imagen', texto: 'Hola', imagen_url: 'https://x.org/a.jpg', video_url: null, estado: 'pendiente', error: null }
  const sinEsperas = { esperar: async () => {} }

  function montar(fila: Record<string, unknown> | null, reservar = true) {
    return baseFalsa((op: Operacion) => {
      if (op.accion === 'select' && op.unica) return { data: fila }
      if (op.accion === 'update' && (op.valores as { estado?: string }).estado === 'publicando') return { data: reservar ? [{ id: U }] : [] }
      return undefined
    })
  }
  const make = (salida: Record<string, unknown> | null, ok = true) => (async (url: string) => {
    const u = String(url)
    if (u.startsWith('https://x.org')) return respuesta('image/jpeg')
    if (u.endsWith('/run')) return Response.json(ok ? { executionId: 'e1', status: 1 } : { executionId: 'e1', status: 3 })
    return Response.json({ status: ok ? 'SUCCESS' : 'ERROR', outputs: salida })
  }) as typeof fetch

  it('publica una vez y guarda el enlace final', async () => {
    const b = montar(FILA)
    const llamadas: string[] = []
    const f = (async (url: string, i?: RequestInit) => { llamadas.push(`${i?.method ?? 'GET'} ${url}`); return make({ enlace: 'https://www.instagram.com/p/abc/' })(url, i) }) as typeof fetch
    const r = await publicarBorrador(b.cliente, U, 'admin', false, { fetcher: f, token: 't', escenario: 99, ...sinEsperas })
    expect(r).toEqual({ ok: true, texto: 'Publicada en Instagram: https://www.instagram.com/p/abc/' })
    expect(llamadas.filter(l => l.endsWith('/run'))).toHaveLength(1)
    expect(b.escrituras()).toMatchObject([
      { valores: { estado: 'publicando', aprobada_por: 'admin' } },
      { valores: { estado: 'publicada', publicacion_url: 'https://www.instagram.com/p/abc/', make_ejecucion: 'e1' } },
    ])
  })

  it('si Make falla queda en error, sin reintentar', async () => {
    const b = montar(FILA)
    let runs = 0
    const f = (async (url: string, i?: RequestInit) => { if (String(url).endsWith('/run')) runs++; return make(null, false)(url, i) }) as typeof fetch
    const r = await publicarBorrador(b.cliente, U, 'admin', false, { fetcher: f, token: 't', escenario: 99, ...sinEsperas })
    expect(r.ok).toBe(false)
    expect(runs).toBe(1)
    expect(b.escrituras().at(-1)?.valores).toMatchObject({ estado: 'error' })
  })

  it('un medio que no vale no llega a Make ni cambia el estado', async () => {
    const b = montar(FILA)
    const r = await publicarBorrador(b.cliente, U, 'admin', false, { fetcher: async () => respuesta('image/png'), token: 't', escenario: 99 })
    expect(r.texto).toContain('JPEG')
    expect(b.escrituras()).toEqual([])
  })

  it('sin escenario configurado no publica nada', async () => {
    const b = montar(FILA)
    const r = await publicarBorrador(b.cliente, U, 'admin', false, { escenario: null })
    expect(r.texto).toContain('REDES_MAKE_SCENARIO_ID')
    expect(b.escrituras()).toEqual([])
  })

  it('X tampoco se publica por Make', async () => {
    const b = montar({ ...FILA, red: 'x', formato: 'texto' })
    expect((await publicarBorrador(b.cliente, U, 'admin', false, { escenario: 99 })).texto).toContain('a mano')
    expect(b.escrituras()).toEqual([])
  })

  it('Threads y WhatsApp no se publican por Make', async () => {
    const b = montar({ ...FILA, red: 'threads', formato: 'texto' })
    expect((await publicarBorrador(b.cliente, U, 'admin', false, { escenario: 99 })).texto).toContain('a mano')
    expect(b.escrituras()).toEqual([])
  })

  it('una «sin confirmar» exige confirmar que no está ya publicada', async () => {
    const dudosa = { ...FILA, estado: 'error', error: `${PREFIJO_SIN_CONFIRMAR}Make no respondió.` }
    const b = montar(dudosa)
    expect((await publicarBorrador(b.cliente, U, 'admin', false, { escenario: 99 })).texto).toContain('compruébalo')
    expect(b.escrituras()).toEqual([])
    const b2 = montar(dudosa)
    const r = await publicarBorrador(b2.cliente, U, 'admin', true, { fetcher: make({ enlace: 'https://www.instagram.com/p/x/' }), token: 't', escenario: 99, ...sinEsperas })
    expect(r.ok).toBe(true)
  })

  it('si otra pulsación ya la reservó, no la publica dos veces', async () => {
    const b = montar(FILA, false)
    let runs = 0
    const f = (async (url: string, i?: RequestInit) => { if (String(url).endsWith('/run')) runs++; return make({})(url, i) }) as typeof fetch
    const r = await publicarBorrador(b.cliente, U, 'admin', false, { fetcher: f, token: 't', escenario: 99 })
    expect(r.ok).toBe(false)
    expect(runs).toBe(0)
  })
})
