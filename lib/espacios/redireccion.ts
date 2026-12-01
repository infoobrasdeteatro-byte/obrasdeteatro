import { leerFiltros, nivelExploracion, rutaMunicipio } from './espacios'

const PARAMETROS_FILTRO = ['pais', 'region', 'm', 'tipo', 'aforo', 'accesible', 'q']

/**
 * /espacios?pais=ES&region=Comunidad+de+Madrid&m=madrid, sin ningún otro
 * filtro, es la misma lista que /espacios/es/madrid: devuelve esa ruta para
 * redirigir con 301 y que no haya dos URL de cada ciudad. Con cualquier otro
 * filtro activo, o sin municipio válido, null. Los parámetros que no son
 * filtros (utm_*) se conservan.
 */
export function redireccionMunicipio(params: URLSearchParams): string | null {
  const crudos = Object.fromEntries(PARAMETROS_FILTRO.map(p => [p, params.get(p) ?? undefined]))
  const f = leerFiltros(crudos)
  if (!f.pais || !f.municipio) return null
  if (nivelExploracion({ ...f, municipio: null }) !== 'municipios') return null

  const resto = new URLSearchParams(params)
  for (const p of PARAMETROS_FILTRO) resto.delete(p)
  const qs = resto.toString()
  return `${rutaMunicipio(f.pais, f.municipio)}${qs ? `?${qs}` : ''}`
}
