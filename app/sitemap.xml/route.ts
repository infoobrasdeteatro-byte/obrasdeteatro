import { MAPAS, urlMapa } from '@/lib/seo/mapas'
import { respuestaXml, xmlIndice } from '@/lib/seo/sitemap-xml'

/** /sitemap.xml: índice de los mapas por tipo (/sitemaps/<tipo>.xml). No lee datos. */
export const dynamic = 'force-static'

export function GET() {
  return respuestaXml(xmlIndice(MAPAS.map(urlMapa)))
}
