import { SITIO } from '@/lib/convocatorias/resumen-semanal'
import { espaciosSitemapOLanza } from '@/lib/espacios/datos'
import { ciudadesSitemap, rutaFicha, rutaMunicipio, type EspacioSitemap } from '@/lib/espacios/espacios'
import { perfilesPublicosOLanza, type PerfilPublicoSitemap } from '@/lib/perfiles/publicos'
import {
  SECCIONES_SITEMAP,
  convocatoriasPublicadasOLanza,
  obrasPublicadasOLanza,
  type EntradaSitemap,
} from './sitemap-datos'
import type { EntradaMapa } from './sitemap-xml'

/**
 * Los mapas del sitio, uno por tipo de página, para que Search Console diga
 * cuántas URL de cada tipo están indexadas. Los reúne el índice /sitemap.xml.
 *
 * Un fallo de lectura LANZA: se sigue sirviendo el último mapa bueno (o un
 * error temporal) en vez de publicar un mapa vacío, que para los buscadores
 * sería haber retirado miles de páginas.
 */
export const MAPAS = ['espacios-fichas', 'espacios-ciudades', 'obras', 'general'] as const
export type Mapa = (typeof MAPAS)[number]

export const urlMapa = (m: Mapa) => `${SITIO}/sitemaps/${m}.xml`

/** «obras.xml» → «obras»; null si no es uno de los mapas. */
export function mapaDeArchivo(archivo: string): Mapa | null {
  return MAPAS.find(m => `${m}.xml` === archivo) ?? null
}

export function entradasFichas(espacios: EspacioSitemap[]): EntradaMapa[] {
  return espacios.map(e => ({
    url: `${SITIO}${rutaFicha(e.slug)}`,
    modificado: e.updated_at,
    frecuencia: 'monthly',
    prioridad: 0.5,
  }))
}

export function entradasCiudades(espacios: EspacioSitemap[]): EntradaMapa[] {
  return ciudadesSitemap(espacios).map(c => ({
    url: `${SITIO}${rutaMunicipio(c.pais_code, c.municipio_slug)}`,
    modificado: c.modificado,
    frecuencia: 'weekly',
    prioridad: 0.6,
  }))
}

export function entradasObras(obras: EntradaSitemap[]): EntradaMapa[] {
  return obras.map(o => ({
    url: `${SITIO}/obras/${encodeURIComponent(o.clave)}`,
    modificado: o.modificado,
    frecuencia: 'monthly',
    prioridad: 0.5,
  }))
}

/** Todo lo demás: portadas de sección, perfiles públicos y convocatorias. */
export function entradasGeneral(perfiles: PerfilPublicoSitemap[], convocatorias: EntradaSitemap[]): EntradaMapa[] {
  return [
    { url: SITIO, frecuencia: 'daily', prioridad: 1 },
    { url: `${SITIO}/espacios`, frecuencia: 'weekly', prioridad: 0.8 },
    ...SECCIONES_SITEMAP.map(s => ({ url: `${SITIO}${s.ruta}`, frecuencia: s.frecuencia, prioridad: s.prioridad })),
    ...perfiles.map(p => ({
      url: `${SITIO}/perfil/${encodeURIComponent(p.slug)}`,
      modificado: p.updated_at,
      frecuencia: 'weekly' as const,
      prioridad: 0.6,
    })),
    ...convocatorias.map(c => ({
      url: `${SITIO}/convocatoria/${encodeURIComponent(c.clave)}`,
      modificado: c.modificado,
      frecuencia: 'weekly' as const,
      prioridad: 0.6,
    })),
  ]
}

export async function entradasMapa(m: Mapa): Promise<EntradaMapa[]> {
  switch (m) {
    case 'espacios-fichas':
      return entradasFichas(await espaciosSitemapOLanza())
    case 'espacios-ciudades':
      return entradasCiudades(await espaciosSitemapOLanza())
    case 'obras':
      return entradasObras(await obrasPublicadasOLanza())
    case 'general': {
      const [perfiles, convocatorias] = await Promise.all([perfilesPublicosOLanza(), convocatoriasPublicadasOLanza()])
      return entradasGeneral(perfiles, convocatorias)
    }
  }
}
