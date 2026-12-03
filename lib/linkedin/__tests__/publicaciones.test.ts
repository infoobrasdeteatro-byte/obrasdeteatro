import { describe, it, expect } from 'vitest'
import {
  IMAGEN_POR_DEFECTO, SITIO,
  borradorCartelera, borradorCiudad, borradorConvocatoria, borradorEspacio, borradorNoticias,
  elegirTipos, enlacePublicacion, extraerOgImage, fechaCanaria, fechaCorta, fechaLarga, fechasPorDefecto,
  PREFIJO_SIN_CONFIRMAR, esEnlaceLinkedin, esSinConfirmar, hashtag, loteDe, recortar, validarEdicion, type Tipo,
} from '../publicaciones'

// Lunes 7-12-2026 a las 07:00 UTC (07:00 en Canarias, invierno).
const LUNES = new Date('2026-12-07T07:00:00Z')

const hashtags = (texto: string) => texto.split('\n').pop()!.split(' ')

describe('fechas en hora canaria', () => {
  it('lote: el lunes de la semana, también de madrugada y en domingo', () => {
    expect(loteDe(LUNES)).toBe('2026-12-07')
    expect(loteDe(new Date('2026-12-13T23:30:00Z'))).toBe('2026-12-07') // domingo 23:30 en Canarias
    expect(loteDe(new Date('2026-12-14T00:30:00Z'))).toBe('2026-12-14')
  })
  it('en verano Canarias va una hora por delante de UTC', () => {
    expect(fechaCanaria(new Date('2026-07-06T23:30:00Z'))).toBe('2026-07-07')
  })
  it('fechas por defecto: martes y jueves siguientes', () => {
    expect(fechasPorDefecto(LUNES)).toEqual(['2026-12-08', '2026-12-10'])
    // Miércoles: jueves de esta semana y martes de la siguiente.
    expect(fechasPorDefecto(new Date('2026-12-09T10:00:00Z'))).toEqual(['2026-12-10', '2026-12-15'])
    // Martes: nunca el mismo día.
    expect(fechasPorDefecto(new Date('2026-12-08T10:00:00Z'))).toEqual(['2026-12-10', '2026-12-15'])
  })
  it('formatos largos y cortos', () => {
    expect(fechaLarga('2027-01-15')).toBe('15 de enero de 2027')
    expect(fechaLarga('2027-01-15T23:30:00Z')).toBe('15 de enero de 2027')
    expect(fechaCorta('2026-12-08')).toBe('martes 8 de diciembre')
  })
})

describe('texto', () => {
  it('recorta en frase completa o en palabra con «…»', () => {
    expect(recortar('Uno dos. Tres cuatro cinco seis.', 20)).toBe('Uno dos.')
    expect(recortar('palabra palabra palabra palabra', 18)).toBe('palabra palabra…')
    expect(recortar(null, 10)).toBe('')
  })
  it('hashtags sin espacios ni signos, con tildes', () => {
    expect(hashtag('Santa Cruz de Tenerife')).toBe('#SantaCruzDeTenerife')
    expect(hashtag('A Coruña')).toBe('#ACoruña')
  })
})

describe('plantillas', () => {
  it('convocatoria: entidad, plazo, dotación, enlace y 2–4 hashtags', () => {
    const b = borradorConvocatoria({
      id: 'c1', title: 'Premio de Dramaturgia', description: 'Para textos teatrales inéditos en español.', category: 'premio',
      deadline: '2027-01-15T22:59:59Z', prize: '3.000 €', entidad_convocante: 'Ayuntamiento de Ejemplo', pais_code: 'ES', ciudad: 'Madrid',
    })
    expect(b.tema).toBe('convocatoria:c1')
    expect(b.enlace_url).toBe(`${SITIO}/convocatoria/c1`)
    expect(b.texto).toContain('Ayuntamiento de Ejemplo abre la convocatoria «Premio de Dramaturgia» (Madrid, España).')
    expect(b.texto).toContain('Plazo: hasta el 15 de enero de 2027.')
    expect(b.texto).toContain('Dotación: 3.000 €')
    expect(b.texto).toContain(b.enlace_url)
    const h = hashtags(b.texto)
    expect(h.length).toBeGreaterThanOrEqual(2)
    expect(h.length).toBeLessThanOrEqual(4)
    expect(h).toContain('#Premios')
    // Párrafos cortos, separados por una línea en blanco.
    expect(b.texto.split('\n\n').length).toBeGreaterThanOrEqual(4)
  })
  it('el resto de tipos enlazan a su página y no pasan de 4 hashtags', () => {
    const borradores = [
      borradorNoticias({ lote: '2026-12-07', titulares: [{ titular: 'A', fuente: 'Medio' }, { titular: 'B', fuente: null }, { titular: 'C', fuente: null }] }),
      borradorEspacio({ slug: 'teatro-x', nombre: 'Teatro X', municipio: 'Sevilla', pais_code: 'ES', aforo: 1200, descripcion: 'Un teatro.' }),
      borradorCiudad({ pais_code: 'ES', municipio: 'Madrid', municipio_slug: 'madrid', total: 150, ejemplos: ['Teatro Español', 'Teatro de la Zarzuela', 'Matadero', 'Otro'] }),
      borradorCartelera({ slug: 'obra-y', titulo: 'Obra Y', compania_nombre: 'Cía Z', sinopsis: 'Sinopsis.', proxima: { inicio: '2026-12-20T19:00:00Z', ciudad: 'Bilbao', lugar_nombre: 'Teatro Arriaga', pais_code: 'ES' } }),
    ]
    expect(borradores.map(b => b.enlace_url)).toEqual([
      `${SITIO}/noticias`, `${SITIO}/espacios/teatro-x`, `${SITIO}/espacios/es/madrid`, `${SITIO}/cartelera/obra-y`,
    ])
    for (const b of borradores) {
      expect(b.texto).toContain(b.enlace_url)
      expect(hashtags(b.texto).length).toBeLessThanOrEqual(4)
      expect(b.texto).not.toMatch(/🚀|disrupt|game.?changer/i)
    }
    expect(borradores[0].tema).toBe('noticias:2026-12-07')
    expect(borradores[1].texto).toContain('Aforo: 1200 localidades.')
    expect(borradores[2].texto).toContain('150 espacios escénicos')
    expect(borradores[2].texto).toContain('Teatro Español, Teatro de la Zarzuela, Matadero')
    expect(borradores[2].tema).toBe('ciudad:es/madrid')
    expect(borradores[3].texto).toContain('Próxima función: 20 de diciembre de 2026, en Teatro Arriaga (Bilbao, España).')
  })
  it('una convocatoria sin entidad ni lugar sigue teniendo una apertura natural', () => {
    const b = borradorConvocatoria({ id: 'c2', title: 'Beca X', description: null, category: 'beca', deadline: null, prize: null, entidad_convocante: null, pais_code: null, ciudad: null })
    expect(b.texto.startsWith('Abierta la convocatoria «Beca X».')).toBe(true)
  })
})

describe('elegirTipos', () => {
  const todos = new Set<Tipo>(['convocatoria', 'espacio', 'noticias', 'ciudad', 'cartelera'])
  it('dos tipos distintos que rotan cada semana', () => {
    const a = elegirTipos(todos, new Set(), '2026-12-07')
    const b = elegirTipos(todos, new Set(), '2026-12-14')
    expect(a).toHaveLength(2)
    expect(new Set(a).size).toBe(2)
    expect(a).not.toEqual(b)
  })
  it('evita los tipos del lote anterior si hay otros', () => {
    const anteriores = new Set<Tipo>(elegirTipos(todos, new Set(), '2026-12-07'))
    for (const t of elegirTipos(todos, anteriores, '2026-12-07')) expect(anteriores.has(t)).toBe(false)
  })
  it('si solo hay tipos repetidos, los usa; si no hay nada, ninguno', () => {
    expect(elegirTipos(new Set<Tipo>(['ciudad']), new Set<Tipo>(['ciudad']), '2026-12-07')).toEqual(['ciudad'])
    expect(elegirTipos(new Set(), new Set(), '2026-12-07')).toEqual([])
  })
})

describe('extraerOgImage', () => {
  it('lee og:image en cualquier orden de atributos y la hace absoluta y https', () => {
    expect(extraerOgImage('<meta content="/img/a.jpg" property="og:image">', `${SITIO}/espacios/x`)).toBe(`${SITIO}/img/a.jpg`)
    expect(extraerOgImage("<meta property='og:image' content='http://cdn.x.org/a.png?w=1&amp;h=2'>", SITIO)).toBe('https://cdn.x.org/a.png?w=1&h=2')
  })
  it('sin og:image, null', () => {
    expect(extraerOgImage('<meta name="description" content="x">', SITIO)).toBeNull()
    expect(extraerOgImage('<meta property="og:image" content="javascript:alert(1)">', SITIO)).toBeNull()
  })
})

describe('validarEdicion', () => {
  const ok = { texto: 'Hola', imagen_url: '', texto_alternativo: '', fecha_prevista: '2026-12-10' }
  it('acepta lo correcto y la imagen vacía', () => {
    expect(validarEdicion(ok, '2026-12-07')).toBeNull()
    expect(validarEdicion({ ...ok, imagen_url: IMAGEN_POR_DEFECTO }, '2026-12-07')).toBeNull()
  })
  it.each([
    [{ texto: '  ' }, /vacío/],
    [{ texto: 'x'.repeat(3001) }, /3\.000/],
    [{ imagen_url: 'http://x.org/a.png' }, /https/],
    [{ fecha_prevista: '2026-12-06' }, /pasado/],
    [{ fecha_prevista: 'mañana' }, /no es válida/],
  ])('rechaza %o', (cambio, motivo) => {
    expect(validarEdicion({ ...ok, ...cambio }, '2026-12-07')).toMatch(motivo)
  })
})

describe('enlacePublicacion', () => {
  it('desde una urn o una url de LinkedIn', () => {
    expect(enlacePublicacion({ urn: 'urn:li:share:7271234567890' })).toBe('https://www.linkedin.com/feed/update/urn:li:share:7271234567890/')
    expect(enlacePublicacion({ url: 'https://www.linkedin.com/feed/update/urn:li:ugcPost:1/' })).toBe('https://www.linkedin.com/feed/update/urn:li:ugcPost:1/')
  })
  it('sin salidas útiles, null', () => {
    expect(enlacePublicacion(null)).toBeNull()
    expect(enlacePublicacion({ urn: 'algo raro' })).toBeNull()
  })
})

describe('publicaciones sin confirmar', () => {
  it('se reconocen por el prefijo del error', () => {
    expect(esSinConfirmar(`${PREFIJO_SIN_CONFIRMAR}Make no confirmó el resultado.`)).toBe(true)
    expect(esSinConfirmar('El escenario de Make falló.')).toBe(false)
    expect(esSinConfirmar(null)).toBe(false)
  })
  it('el enlace que se guarda a mano tiene que ser de linkedin.com', () => {
    expect(esEnlaceLinkedin('https://www.linkedin.com/feed/update/urn:li:activity:7534266547108954112/')).toBe(true)
    expect(esEnlaceLinkedin('https://linkedin.com/posts/x')).toBe(true)
    expect(esEnlaceLinkedin('https://evil-linkedin.com/x')).toBe(false)
    expect(esEnlaceLinkedin('http://www.linkedin.com/x')).toBe(false)
  })
})
