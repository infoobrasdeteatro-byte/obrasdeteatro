import { describe, it, expect } from 'vitest'
import { descargarFeedYoutube } from '../importar'
import { urlFeedYoutubeSubidas } from '../feeds'

const CANAL = 'UCxsJKNct8hWaEUbomHFBEew'
const sinEspera = async () => {}

/** fetch falso que responde, por orden, con los códigos indicados. */
function fetchCon(codigos: number[]) {
  const pedidas: string[] = []
  const fetcher = (async (url: string) => {
    pedidas.push(url)
    const status = codigos[pedidas.length - 1] ?? 200
    return new Response(status === 200 ? '<feed/>' : '', { status })
  }) as unknown as typeof fetch
  return { fetcher, pedidas }
}

describe('urlFeedYoutubeSubidas', () => {
  it('pasa de UC… a la lista de subidas UU…', () => {
    expect(urlFeedYoutubeSubidas(CANAL)).toBe('https://www.youtube.com/feeds/videos.xml?playlist_id=UUxsJKNct8hWaEUbomHFBEew')
  })
  it('sin un ID de canal válido no hay segunda vía', () => {
    expect(urlFeedYoutubeSubidas('@cartografiasteatrales')).toBeNull()
    expect(urlFeedYoutubeSubidas('UCcorto')).toBeNull()
  })
})

const LISTA = 'https://www.youtube.com/feeds/videos.xml?playlist_id=UUxsJKNct8hWaEUbomHFBEew'
const POR_CANAL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CANAL}`

describe('descargarFeedYoutube', () => {
  it('a la primera, una sola petición, por la lista de subidas', async () => {
    const { fetcher, pedidas } = fetchCon([200])
    expect(await descargarFeedYoutube(CANAL, fetcher, sinEspera)).toBe('<feed/>')
    expect(pedidas).toEqual([LISTA])
  })

  it('caso diciembre 2026: channel_id da 503 y la lista 200', async () => {
    const pedidas: string[] = []
    const fetcher = (async (url: string) => {
      pedidas.push(url)
      return url.includes('channel_id') ? new Response('', { status: 503 }) : new Response('<feed/>', { status: 200 })
    }) as unknown as typeof fetch
    expect(await descargarFeedYoutube(CANAL, fetcher, sinEspera)).toBe('<feed/>')
    expect(pedidas).toEqual([LISTA])
  })

  it('con 503 en la lista de subidas, el segundo intento es por channel_id y funciona', async () => {
    const { fetcher, pedidas } = fetchCon([503, 200])
    expect(await descargarFeedYoutube(CANAL, fetcher, sinEspera)).toBe('<feed/>')
    expect(pedidas).toEqual([LISTA, POR_CANAL])
  })

  it('alterna las dos vías, se rinde tras cuatro intentos y el error los resume', async () => {
    const { fetcher, pedidas } = fetchCon([503, 503, 404, 500, 200])
    const error = (await descargarFeedYoutube(CANAL, fetcher, sinEspera).then(() => null, e => e)) as Error
    expect(pedidas).toEqual([LISTA, POR_CANAL, LISTA, POR_CANAL])
    expect(error.message).toContain('www.youtube.com no respondió tras 4 intentos (lista de subidas 503, channel_id 503, lista de subidas 404, channel_id 500)')
    expect(error.message).toContain('se reintenta en la importación de mañana y no se pierde ni se duplica ningún episodio')
  })

  it('un canal sin ID UC… pide solo por channel_id', async () => {
    const { fetcher, pedidas } = fetchCon([503, 200])
    expect(await descargarFeedYoutube('@cartografiasteatrales', fetcher, sinEspera)).toBe('<feed/>')
    expect(pedidas).toHaveLength(2)
    expect(pedidas.every(u => u.includes('channel_id=') && !u.includes('playlist_id'))).toBe(true)
  })

  it('un 403 no se reintenta: una sola petición y el error original', async () => {
    const { fetcher, pedidas } = fetchCon([403, 200])
    await expect(descargarFeedYoutube(CANAL, fetcher, sinEspera)).rejects.toThrow('respondió 403')
    expect(pedidas).toEqual([LISTA])
  })
})
