import { describe, it, expect, vi, beforeEach } from 'vitest'

const lecturas = vi.hoisted(() => ({ espacios: vi.fn() }))
vi.mock('@/lib/espacios/datos', () => ({ espaciosSitemapOLanza: lecturas.espacios }))

import { GET as indice } from '@/app/sitemap.xml/route'
import { GET as mapa } from '@/app/sitemaps/[archivo]/route'
import { SECCIONES_SITEMAP } from '../sitemap-datos'
import { entradasCiudades, entradasFichas, entradasGeneral, entradasObras } from '../mapas'
import { fechaW3C, xmlMapa } from '../sitemap-xml'

const B = 'https://www.obrasdeteatro.com'
const pedir = (archivo: string) => mapa(new Request(`${B}/sitemaps/${archivo}`), { params: Promise.resolve({ archivo }) })

const ESPACIOS = [
  { slug: 'a', pais_code: 'ES', municipio_slug: 'cordoba', updated_at: '2026-10-09T10:00:00+00:00' },
  { slug: 'b', pais_code: 'ES', municipio_slug: 'cordoba', updated_at: '2026-11-02T10:00:00+00:00' },
  { slug: 'c', pais_code: 'AR', municipio_slug: 'cordoba', updated_at: null },
]

beforeEach(() => {
  lecturas.espacios.mockReset().mockResolvedValue(ESPACIOS)
})

describe('/sitemap.xml', () => {
  it('es un índice con los cuatro mapas', async () => {
    const xml = await indice().text()
    expect(xml).toContain('<sitemapindex')
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1])).toEqual([
      `${B}/sitemaps/espacios-fichas.xml`,
      `${B}/sitemaps/espacios-ciudades.xml`,
      `${B}/sitemaps/obras.xml`,
      `${B}/sitemaps/general.xml`,
    ])
  })
})

describe('/sitemaps/<tipo>.xml', () => {
  it('sirve XML con las fichas', async () => {
    const r = await pedir('espacios-fichas.xml')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toContain('application/xml')
    expect(await r.text()).toContain(`<loc>${B}/espacios/a</loc>\n<lastmod>2026-10-09T10:00:00.000Z</lastmod>`)
  })

  it('un nombre que no es un mapa da 404', async () => {
    expect((await pedir('otro.xml')).status).toBe(404)
    expect((await pedir('obras')).status).toBe(404)
  })

  it('un fallo de lectura lanza: nunca se publica un mapa vacío', async () => {
    lecturas.espacios.mockRejectedValue(new Error('caída'))
    await expect(pedir('espacios-ciudades.xml')).rejects.toThrow('caída')
  })
})

describe('entradas y lastmod', () => {
  it('cada ficha lleva su updated_at; sin fecha no sale lastmod', () => {
    const xml = xmlMapa(entradasFichas(ESPACIOS))
    expect(xml.match(/<lastmod>/g)).toHaveLength(2)
    expect(fechaW3C(null)).toBeNull()
    expect(fechaW3C('no es fecha')).toBeNull()
  })

  it('una ciudad por país y municipio, con la fecha de su espacio más reciente', () => {
    expect(entradasCiudades(ESPACIOS).map(e => [e.url, e.modificado])).toEqual([
      [`${B}/espacios/ar/cordoba`, null],
      [`${B}/espacios/es/cordoba`, '2026-11-02T10:00:00+00:00'],
    ])
  })

  it('el mapa general lleva la portada, /espacios, las secciones, los perfiles y las convocatorias', () => {
    const urls = entradasGeneral([{ slug: 'ana', updated_at: null }], [{ clave: 'c1', modificado: null }]).map(e => e.url)
    expect(urls).toEqual([B, `${B}/espacios`, ...SECCIONES_SITEMAP.map(s => B + s.ruta), `${B}/perfil/ana`, `${B}/convocatoria/c1`])
  })

  it('escapa las URL', () => {
    expect(xmlMapa([{ url: 'https://x/?a=1&b=2', frecuencia: 'daily', prioridad: 1 }])).toContain('?a=1&amp;b=2')
    expect(entradasObras([{ clave: 'a b', modificado: null }])[0].url).toBe(`${B}/obras/a%20b`)
  })
})
