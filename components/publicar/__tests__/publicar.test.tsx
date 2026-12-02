import { describe, it, expect, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }))

import BotonPublicar from '../BotonPublicar'
import ContextoPublicar from '../ContextoPublicar'
import { esDestinoPublicar, loginParaPublicar, registroParaPublicar } from '@/lib/publicar'

describe('«Publica tu convocatoria» y «Publica tu casting»', () => {
  it('sin sesión van al registro con la vuelta al formulario', () => {
    expect(registroParaPublicar('/convocatoria/nueva')).toBe('/auth/registro?next=%2Fconvocatoria%2Fnueva')
    expect(registroParaPublicar('/castings/nuevo')).toBe('/auth/registro?next=%2Fcastings%2Fnuevo')
    expect(loginParaPublicar('/castings/nuevo')).toBe('/auth/login?next=%2Fcastings%2Fnuevo')
  })

  it('el botón enlaza al formulario (sin JavaScript también funciona)', () => {
    const html = renderToStaticMarkup(<BotonPublicar destino="/castings/nuevo" />)
    expect(html).toContain('href="/castings/nuevo"')
    expect(html).toContain('Publica tu casting')
    expect(renderToStaticMarkup(<BotonPublicar destino="/convocatoria/nueva" />)).toContain('Publica tu convocatoria')
  })

  it('el registro y el login muestran el contexto solo cuando se llega desde ahí', () => {
    expect(esDestinoPublicar('/castings/nuevo')).toBe(true)
    expect(esDestinoPublicar('/precios')).toBe(false)
    expect(renderToStaticMarkup(<ContextoPublicar next="/precios" variante="registro" />)).toBe('')
    const conv = renderToStaticMarkup(<ContextoPublicar next="/convocatoria/nueva" variante="registro" />)
    expect(conv).toContain('Publica tu convocatoria gratis')
    expect(conv).toContain('hasta 3 convocatorias al mes')
    expect(conv).toContain('href="/auth/login?next=%2Fconvocatoria%2Fnueva"')
    const cast = renderToStaticMarkup(<ContextoPublicar next="/castings/nuevo" variante="login" />)
    expect(cast).toContain('Publica tu casting gratis')
    expect(cast).toContain('1 casting al mes gratis')
    expect(cast).not.toContain('Ya tengo cuenta')
  })
})
