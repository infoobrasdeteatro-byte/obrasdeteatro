import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import CabeceraEspacio from '../CabeceraEspacio'

const CON_FOTO = {
  nombre: 'Teatro Real',
  imagen_url: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Teatro.jpg',
  imagen_autor: 'Ana',
  imagen_licencia: 'CC BY-SA 4.0',
  imagen_fuente_url: 'https://commons.wikimedia.org/wiki/File:Teatro.jpg',
}
const pintar = (e: Partial<Record<keyof typeof CON_FOTO, string | null>>) =>
  renderToStaticMarkup(<CabeceraEspacio espacio={{ ...CON_FOTO, ...e } as Parameters<typeof CabeceraEspacio>[0]['espacio']} />)

describe('cabecera de la ficha de un espacio', () => {
  it('sin foto no pinta nada, ni siquiera el hueco', () => {
    expect(pintar({ imagen_url: null, imagen_autor: null, imagen_licencia: null, imagen_fuente_url: null })).toBe('')
  })

  it('una foto que no se puede publicar tampoco deja hueco', () => {
    expect(pintar({ imagen_licencia: null })).toBe('')
    expect(pintar({ imagen_fuente_url: null })).toBe('')
    expect(pintar({ imagen_url: 'https://otro.com/foto.jpg' })).toBe('')
  })

  it('con foto, la imagen y su crédito, como antes', () => {
    const html = pintar({})
    expect(html).toContain('class="esp-cabecera"')
    expect(html).toContain('alt="Teatro Real"')
    expect(html).toContain('class="esp-credito"')
    expect(html).toContain('Foto: Ana · CC BY-SA 4.0 · Wikimedia Commons')
  })
})
