/**
 * Lote semanal de borradores para LinkedIn (solo servidor, clave de servicio).
 *
 * Lee contenido real publicado, descarta los temas que ya salieron en las
 * últimas semanas, elige 2 tipos distintos (rotando cada semana), redacta los
 * borradores con las plantillas, busca la imagen Open Graph de cada página
 * enlazada y los guarda como «pendiente». Un lote ya preparado no se repite.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { leerTodasLasPaginas } from '@/lib/espacios/paginar'
import {
  IMAGEN_POR_DEFECTO, POR_LOTE, SEMANAS_SIN_REPETIR,
  borradorCartelera, borradorCiudad, borradorConvocatoria, borradorEspacio, borradorNoticias,
  elegirTipos, extraerOgImage, fechaCanaria, fechasPorDefecto, loteDe, sumarDias,
  type Borrador, type CarteleraDatos, type ConvocatoriaDatos, type EspacioDatos, type Tipo,
} from './publicaciones'

const SEMANA_MS = 7 * 86_400_000
/** Una convocatoria se anuncia si le quedan al menos estos días tras la última fecha del lote. */
const MARGEN_PLAZO_DIAS = 5
const MIN_NOTICIAS = 3
const TIEMPO_MAX_PAGINA_MS = 5_000

type Cliente = SupabaseClient

/** Un candidato por tipo (el primero cuyo tema no se ha usado), o ninguno. */
export async function cargarCandidatos(supabase: Cliente, ahora: Date, usados: ReadonlySet<string>, ultimaFecha: string): Promise<Map<Tipo, Borrador>> {
  const lote = loteDe(ahora)
  const ahoraIso = ahora.toISOString()
  const desdeSemana = new Date(ahora.getTime() - SEMANA_MS).toISOString()
  const limitePlazo = `${sumarDias(ultimaFecha, MARGEN_PLAZO_DIAS)}T00:00:00Z`

  const [convocatorias, noticias, espacios, funciones] = await Promise.all([
    supabase.from('calls')
      .select('id, title, description, category, deadline, prize, entidad_convocante, pais_code, ciudad')
      .eq('estado', 'publicado').is('deleted_at', null).gt('deadline', limitePlazo)
      .order('deadline', { ascending: true }).limit(40),
    supabase.from('noticias').select('titular, fuente_id, publicado_at')
      .eq('estado', 'publicada').gte('publicado_at', desdeSemana).order('publicado_at', { ascending: false }).limit(12),
    supabase.from('espacios_escenicos')
      .select('slug, nombre, municipio, pais_code, aforo, descripcion')
      .eq('estado', 'publicado').not('imagen_url', 'is', null).not('descripcion', 'is', null)
      .order('verificado', { ascending: false }).order('updated_at', { ascending: false }).limit(150),
    supabase.from('funciones').select('espectaculo_id, inicio, ciudad, lugar_nombre, pais_code')
      .gt('inicio', ahoraIso).order('inicio', { ascending: true }).limit(60),
  ])
  for (const r of [convocatorias, noticias, espacios, funciones]) {
    if (r.error) throw new Error(`linkedin: no se pudo leer el contenido: ${r.error.message}`)
  }

  const candidatos = new Map<Tipo, Borrador>()
  const primero = <T>(lista: T[], hacer: (x: T) => Borrador) => {
    for (const x of lista) {
      const b = hacer(x)
      if (!usados.has(b.tema)) return b
    }
    return null
  }

  // Convocatorias: las que tienen entidad y descripción, primero.
  const listaConv = ((convocatorias.data ?? []) as ConvocatoriaDatos[])
    .sort((a, b) => Number(!!b.entidad_convocante && !!b.description) - Number(!!a.entidad_convocante && !!a.description))
  const conv = primero(listaConv, borradorConvocatoria)
  if (conv) candidatos.set('convocatoria', conv)

  // Noticias de la semana: el tema es el lote, así que solo se usa una vez por semana.
  const titulares = (noticias.data ?? []) as { titular: string; fuente_id: string | null }[]
  if (titulares.length >= MIN_NOTICIAS) {
    const ids = [...new Set(titulares.map(t => t.fuente_id).filter((x): x is string => !!x))]
    const { data: fuentes } = ids.length
      ? await supabase.from('noticias_fuentes').select('id, nombre').in('id', ids)
      : { data: [] as { id: string; nombre: string }[] }
    const nombre = new Map(((fuentes ?? []) as { id: string; nombre: string }[]).map(f => [f.id, f.nombre]))
    const n = borradorNoticias({ lote, titulares: titulares.map(t => ({ titular: t.titular, fuente: t.fuente_id ? nombre.get(t.fuente_id) ?? null : null })) })
    if (!usados.has(n.tema)) candidatos.set('noticias', n)
  }

  const esp = primero((espacios.data ?? []) as EspacioDatos[], borradorEspacio)
  if (esp) candidatos.set('espacio', esp)

  // Ciudades: las de más espacios publicados, de mayor a menor.
  const ciudad = await candidatoCiudad(supabase, usados)
  if (ciudad) candidatos.set('ciudad', ciudad)

  // Cartelera: espectáculos publicados con una función futura.
  const proximas = new Map<string, CarteleraDatos['proxima']>()
  for (const f of (funciones.data ?? []) as { espectaculo_id: string; inicio: string; ciudad: string | null; lugar_nombre: string | null; pais_code: string | null }[]) {
    if (!proximas.has(f.espectaculo_id)) proximas.set(f.espectaculo_id, { inicio: f.inicio, ciudad: f.ciudad, lugar_nombre: f.lugar_nombre, pais_code: f.pais_code })
  }
  if (proximas.size) {
    const { data, error } = await supabase.from('espectaculos').select('id, slug, titulo, compania_nombre, sinopsis')
      .eq('estado', 'publicado').in('id', [...proximas.keys()])
    if (error) throw new Error(`linkedin: no se pudo leer la cartelera: ${error.message}`)
    const lista = ((data ?? []) as { id: string; slug: string | null; titulo: string; compania_nombre: string | null; sinopsis: string | null }[])
      .filter(e => !!e.slug)
      .sort((a, b) => (proximas.get(a.id)!.inicio < proximas.get(b.id)!.inicio ? -1 : 1))
      .map(e => ({ slug: e.slug!, titulo: e.titulo, compania_nombre: e.compania_nombre, sinopsis: e.sinopsis, proxima: proximas.get(e.id) ?? null }))
    const cart = primero(lista, borradorCartelera)
    if (cart) candidatos.set('cartelera', cart)
  }

  return candidatos
}

async function candidatoCiudad(supabase: Cliente, usados: ReadonlySet<string>): Promise<Borrador | null> {
  type Fila = { nombre: string; pais_code: string; municipio: string | null; municipio_slug: string | null; verificado: boolean | null }
  const { data, error } = await leerTodasLasPaginas<Fila>((desde, hasta) =>
    supabase.from('espacios_escenicos').select('nombre, pais_code, municipio, municipio_slug, verificado')
      .eq('estado', 'publicado').order('id', { ascending: true }).range(desde, hasta))
  if (error) throw new Error(`linkedin: no se pudieron leer los espacios: ${error.message}`)

  const ciudades = new Map<string, { pais_code: string; municipio: string; municipio_slug: string; nombres: { nombre: string; verificado: boolean }[] }>()
  for (const e of data) {
    if (!e.municipio || !e.municipio_slug) continue
    const clave = `${e.pais_code}/${e.municipio_slug}`
    const c = ciudades.get(clave) ?? { pais_code: e.pais_code, municipio: e.municipio, municipio_slug: e.municipio_slug, nombres: [] }
    c.nombres.push({ nombre: e.nombre, verificado: !!e.verificado })
    ciudades.set(clave, c)
  }
  const orden = [...ciudades.values()].sort((a, b) => b.nombres.length - a.nombres.length || a.municipio.localeCompare(b.municipio, 'es'))
  for (const c of orden) {
    const b = borradorCiudad({
      pais_code: c.pais_code, municipio: c.municipio, municipio_slug: c.municipio_slug, total: c.nombres.length,
      ejemplos: c.nombres.sort((x, y) => Number(y.verificado) - Number(x.verificado)).map(n => n.nombre),
    })
    if (!usados.has(b.tema)) return b
  }
  return null
}

/** La imagen og:image de la página enlazada; si no hay o falla, la de la web. */
export async function imagenDePagina(url: string, fetcher: typeof fetch = fetch): Promise<string> {
  try {
    const r = await fetcher(url, { headers: { accept: 'text/html' }, signal: AbortSignal.timeout(TIEMPO_MAX_PAGINA_MS), cache: 'no-store' })
    if (!r.ok) return IMAGEN_POR_DEFECTO
    return extraerOgImage(await r.text(), url) ?? IMAGEN_POR_DEFECTO
  } catch {
    return IMAGEN_POR_DEFECTO
  }
}

export type ResultadoLote =
  | { tipo: 'creado'; lote: string; filas: { tipo: Tipo; titulo: string; fecha_prevista: string }[] }
  | { tipo: 'ya_preparado'; lote: string }
  | { tipo: 'sin_contenido'; lote: string }

/**
 * Prepara el lote de la semana de `ahora`. No hace nada si ya hay al menos
 * 2 borradores no descartados en ese lote.
 */
export async function prepararLote(supabase: Cliente, ahora: Date, fetcher: typeof fetch = fetch): Promise<ResultadoLote> {
  const lote = loteDe(ahora)
  const desde = new Date(ahora.getTime() - SEMANAS_SIN_REPETIR * SEMANA_MS).toISOString()
  const [actual, recientes, anterior] = await Promise.all([
    supabase.from('linkedin_publicaciones').select('tema, estado').eq('lote', lote),
    supabase.from('linkedin_publicaciones').select('tema').gte('created_at', desde).limit(1000),
    supabase.from('linkedin_publicaciones').select('tipo').eq('lote', sumarDias(lote, -7)),
  ])
  for (const r of [actual, recientes, anterior]) {
    if (r.error) throw new Error(`linkedin: no se pudieron leer las publicaciones: ${r.error.message}`)
  }
  const vivos = ((actual.data ?? []) as { tema: string; estado: string }[]).filter(f => f.estado !== 'descartada')
  if (vivos.length >= POR_LOTE) return { tipo: 'ya_preparado', lote }

  const usados = new Set([...(recientes.data ?? []), ...(actual.data ?? [])].map(f => (f as { tema: string }).tema))
  const fechas = fechasPorDefecto(ahora)
  const candidatos = await cargarCandidatos(supabase, ahora, usados, fechas[fechas.length - 1])
  const anteriores = new Set(((anterior.data ?? []) as { tipo: Tipo }[]).map(f => f.tipo))
  const tipos = elegirTipos(new Set(candidatos.keys()), anteriores, lote, POR_LOTE - vivos.length)
  if (!tipos.length) return { tipo: 'sin_contenido', lote }

  const filas = await Promise.all(tipos.map(async (tipo, i) => {
    const b = candidatos.get(tipo)!
    return { ...b, lote, imagen_url: await imagenDePagina(b.enlace_url, fetcher), fecha_prevista: fechas[Math.min(i + vivos.length, fechas.length - 1)], estado: 'pendiente' }
  }))
  const { error } = await supabase.from('linkedin_publicaciones').insert(filas)
  if (error) throw new Error(`linkedin: no se pudo guardar el lote: ${error.message}`)
  return { tipo: 'creado', lote, filas: filas.map(f => ({ tipo: f.tipo, titulo: f.titulo, fecha_prevista: f.fecha_prevista })) }
}

/** Para el panel: hoy en Canarias. */
export const hoyCanaria = (ahora = new Date()) => fechaCanaria(ahora)
