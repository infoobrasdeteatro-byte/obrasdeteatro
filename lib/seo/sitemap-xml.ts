/**
 * XML de los mapas del sitio (https://www.sitemaps.org/protocol.html).
 *
 * Next genera varios sitemaps (generateSitemaps) pero no el índice que los
 * reúne, así que el índice (/sitemap.xml) y sus cuatro mapas
 * (/sitemaps/<tipo>.xml) son rutas propias que usan estas funciones.
 */
export type Frecuencia = 'daily' | 'weekly' | 'monthly'

export type EntradaMapa = {
  url: string
  /** Fecha real de modificación. Sin fecha, la entrada sale sin <lastmod>: nunca se inventa. */
  modificado?: string | null
  frecuencia: Frecuencia
  prioridad: number
}

export const escaparXml = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

/** Fecha W3C, o null si no hay fecha o no se entiende. */
export function fechaW3C(fecha: string | null | undefined): string | null {
  if (!fecha) return null
  const d = new Date(fecha)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const CABECERA = '<?xml version="1.0" encoding="UTF-8"?>'
const ESQUEMA = 'http://www.sitemaps.org/schemas/sitemap/0.9'

export function xmlMapa(entradas: EntradaMapa[]): string {
  const urls = entradas.map(e => {
    const fecha = fechaW3C(e.modificado)
    return [
      '<url>',
      `<loc>${escaparXml(e.url)}</loc>`,
      ...(fecha ? [`<lastmod>${fecha}</lastmod>`] : []),
      `<changefreq>${e.frecuencia}</changefreq>`,
      `<priority>${e.prioridad}</priority>`,
      '</url>',
    ].join('\n')
  })
  return [CABECERA, `<urlset xmlns="${ESQUEMA}">`, ...urls, '</urlset>', ''].join('\n')
}

export function xmlIndice(urls: string[]): string {
  return [
    CABECERA,
    `<sitemapindex xmlns="${ESQUEMA}">`,
    ...urls.map(u => `<sitemap>\n<loc>${escaparXml(u)}</loc>\n</sitemap>`),
    '</sitemapindex>',
    '',
  ].join('\n')
}

export function respuestaXml(xml: string): Response {
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
