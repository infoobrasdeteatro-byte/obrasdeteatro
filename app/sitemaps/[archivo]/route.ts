import { entradasMapa, mapaDeArchivo } from '@/lib/seo/mapas'
import { respuestaXml, xmlMapa } from '@/lib/seo/sitemap-xml'

/**
 * /sitemaps/espacios-fichas.xml, espacios-ciudades.xml, obras.xml y general.xml
 * (lib/seo/mapas.ts). Se generan en la primera visita, no en el build, y se
 * regeneran como mucho cada hora; si la lectura falla, se conserva el anterior.
 */
export const dynamic = 'force-static'
export const revalidate = 3600
export function generateStaticParams() {
  return []
}

type Contexto = { params: Promise<{ archivo: string }> }

export async function GET(_peticion: Request, { params }: Contexto) {
  const mapa = mapaDeArchivo((await params).archivo)
  if (!mapa) return new Response('No encontrado', { status: 404 })
  return respuestaXml(xmlMapa(await entradasMapa(mapa)))
}
