import { describe, it, expect } from 'vitest'
import { NextRequest } from 'next/server'
import { middleware } from '../../../middleware'
import { MAX_META, filtroSinIndexar, leerFiltros, lugarCiudad, metaFicha } from '../espacios'
import { redireccionMunicipio } from '../redireccion'

const ir = (qs: string) => redireccionMunicipio(new URLSearchParams(qs))

describe('filtro por municipio → página de la ciudad', () => {
  it('solo país, región y municipio: redirige', () => {
    expect(ir('pais=ES&region=Comunidad+de+Madrid&m=madrid')).toBe('/espacios/es/madrid')
    expect(ir('pais=es&region=Comunidad+de+Madrid&m=madrid')).toBe('/espacios/es/madrid')
  })

  it('los campos vacíos del formulario no cuentan como filtro', () => {
    expect(ir('pais=ES&region=Comunidad+de+Madrid&m=madrid&tipo=&aforo=&q=')).toBe('/espacios/es/madrid')
  })

  it('con otro filtro, o sin municipio válido, no redirige', () => {
    const base = 'pais=ES&region=Comunidad+de+Madrid&m=madrid'
    for (const qs of [`${base}&tipo=teatro`, `${base}&aforo=mas500`, `${base}&accesible=1`, `${base}&q=real`,
      '', 'pais=ES', 'pais=ES&region=Comunidad+de+Madrid', 'pais=ES&m=madrid', 'pais=XX&region=X&m=madrid',
      'pais=ES&region=Comunidad+de+Madrid&m=..%2Fadmin']) {
      expect(ir(qs), qs).toBeNull()
    }
  })

  it('conserva los parámetros que no son filtros', () => {
    expect(ir('pais=ES&region=Comunidad+de+Madrid&m=madrid&utm_source=x')).toBe('/espacios/es/madrid?utm_source=x')
  })

  it('el middleware responde 301', async () => {
    const r = await middleware(new NextRequest('https://www.obrasdeteatro.com/espacios?pais=ES&region=Comunidad+de+Madrid&m=madrid'))
    expect(r.status).toBe(301)
    expect(r.headers.get('location')).toBe('https://www.obrasdeteatro.com/espacios/es/madrid')
  })
})

describe('qué filtros no se indexan', () => {
  it('sin filtros y solo país quedan como están', () => {
    expect(filtroSinIndexar(leerFiltros({}))).toBe(false)
    expect(filtroSinIndexar(leerFiltros({ pais: 'ES' }))).toBe(false)
    expect(filtroSinIndexar(leerFiltros({ pais: 'ES', region: '', tipo: '' }))).toBe(false)
  })

  it('el resto de combinaciones, noindex', () => {
    for (const f of [{ pais: 'ES', region: 'Comunidad de Madrid' }, { pais: 'ES', tipo: 'teatro' }, { tipo: 'sala' }, { q: 'real' },
      { accesible: '1' }, { aforo: 'mas500' }, { pais: 'ES', region: 'Comunidad de Madrid', m: 'madrid', tipo: 'teatro' }]) {
      expect(filtroSinIndexar(leerFiltros(f)), JSON.stringify(f)).toBe(true)
    }
  })
})

describe('textos para buscadores', () => {
  it('la ciudad lleva su país, sin repetirlo', () => {
    expect(lugarCiudad('Córdoba', 'ES')).toBe('Córdoba, España')
    expect(lugarCiudad('Córdoba', 'AR')).toBe('Córdoba, Argentina')
    expect(lugarCiudad('Panamá', 'PA')).toBe('Panamá')
  })

  const vacia = {
    nombre: 'Teatro Vierci', tipo: 'teatro', municipio: 'Asunción', isla: null, region: 'Asunción', pais_code: 'PY', direccion: null,
    aforo: null, accesibilidad: null, telefono: null, email: null, web: null, descripcion: null,
  }

  it('sin datos no promete dirección, contacto ni aforo', () => {
    expect(metaFicha(vacia)).toBe('Teatro Vierci: teatro en Asunción, Paraguay. Mapa y cómo llegar.')
  })

  it('añade solo los datos que existen', () => {
    expect(metaFicha({ ...vacia, direccion: 'Calle Palma 1.', aforo: 300, telefono: '123', web: 'https://x.org' }))
      .toBe('Teatro Vierci: teatro en Asunción, Paraguay. Dirección: Calle Palma 1. Aforo: 300 localidades. Con teléfono y web. Mapa y cómo llegar.')
    expect(metaFicha({ ...vacia, accesibilidad: 'no', direccion: '  ', web: 'javascript:alert(1)' })).toBe(metaFicha(vacia))
  })

  it('el texto propio manda y los datos que no caben se omiten', () => {
    expect(metaFicha({ ...vacia, descripcion: 'Texto propio.' })).toBe('Texto propio.')
    const larga = metaFicha({ ...vacia, direccion: 'x'.repeat(200), aforo: 80 })
    expect(larga.length).toBeLessThanOrEqual(MAX_META)
    expect(larga).toContain('Aforo: 80')
  })
})
