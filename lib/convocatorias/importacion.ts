import { normalizarDominio, PAISES_NOTICIAS } from '@/lib/noticias/importacion'

/**
 * Validación del lote que Make envía a POST /api/convocatorias/import.
 *
 * Mismo planteamiento que lib/noticias/importacion.ts: validación manual (sin
 * zod), solo de la FORMA de los datos. Lo que depende de la base (duplicados
 * por URL de bases, perfil de la Redacción) lo resuelve la ruta, y las reglas
 * de estado y de datos obligatorios las vuelve a imponer el trigger
 * calls_sync_estado(), que es quien manda.
 */

export const MAX_CONVOCATORIAS_POR_LOTE = 25
/** Artículos descartados por el modelo que se pueden informar en un lote. */
export const MAX_DESCARTADOS_POR_LOTE = 200
export const MAX_BYTES_CUERPO = 256 * 1024
export const MAX_TITULO = 200
export const MAX_RESUMEN = 600
export const MAX_ENTIDAD = 200
export const MAX_CIUDAD = 100
export const MAX_DOTACION = 200
export const MAX_LOTE = 100
export const MAX_URL = 2000

/**
 * Las cinco categorías que eligen las personas (formulario de alertas y de
 * convocatorias). calls_category_check admite además «casting», que solo
 * llega desde Make y siempre entra en revisión: ver CATEGORIAS_DE_MAKE.
 */
export const CATEGORIAS_IMPORTABLES: ReadonlySet<string> = new Set(['festival', 'premio', 'residencia', 'beca', 'ayuda'])
/** Lo que acepta la importación desde Make (y la edición de moderación). */
export const CATEGORIAS_DE_MAKE: ReadonlySet<string> = new Set([...CATEGORIAS_IMPORTABLES, 'casting'])

/** Motivos con los que el modelo de Make informa de lo que descarta (convocatorias_descartes.motivo). */
export const MOTIVOS_DESCARTE_MAKE: ReadonlySet<string> = new Set([
  'no_es_convocatoria', 'no_escenica', 'sin_fecha_limite', 'cerrada', 'fuera_de_ambito',
  'resultado_o_noticia', 'curso_o_empleo', 'duplicada_en_lote', 'otro',
])

/** «GALERTAS-2026-12-03» → «GALERTAS»: la fuente que se guarda con cada descarte. */
export function fuenteDeLote(lote: string): string {
  return (lote.split('-')[0] || lote).slice(0, 40).toUpperCase()
}

export type DescarteEntrante = { titulo: string | null; url: string | null; motivo: string; detalle: string | null }

export const ZONA_HORARIA = 'Europe/Madrid'

export type ConvocatoriaEntrante = {
  titulo: string
  resumen: string
  categoria: string
  pais_code: string
  ciudad: string | null
  entidad_convocante: string
  /** null = «plazo por confirmar» (solo en lotes que no son BDNS-). */
  fecha_limite: string | null
  dotacion: string | null
  url_bases: string
  fuente_dominio: string
}

export type SobreValidado =
  | { ok: true; lote: string; convocatorias: unknown[]; descartados: DescarteEntrante[] }
  | { ok: false; error: string }

export type ConvocatoriaValidada =
  | { ok: true; convocatoria: ConvocatoriaEntrante }
  | { ok: false; motivo: string }

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * El sobre: { lote, convocatorias: [0..25], descartados?: [0..200] }, con al
 * menos una de las dos listas no vacía. Si falla, el lote entero es un 400.
 * Un descartado mal formado no tumba el lote: se ignora.
 */
export function validarSobre(cuerpo: unknown): SobreValidado {
  if (!esObjeto(cuerpo)) {
    return { ok: false, error: 'El cuerpo debe ser un objeto JSON con «lote» y «convocatorias».' }
  }

  const { lote, convocatorias, descartados } = cuerpo
  if (typeof lote !== 'string' || lote.trim() === '' || lote.trim().length > MAX_LOTE) {
    return { ok: false, error: `«lote» debe ser un texto de 1 a ${MAX_LOTE} caracteres.` }
  }
  if (!Array.isArray(convocatorias)) {
    return { ok: false, error: '«convocatorias» debe ser una lista.' }
  }
  if (convocatorias.length > MAX_CONVOCATORIAS_POR_LOTE) {
    return { ok: false, error: `Como máximo ${MAX_CONVOCATORIAS_POR_LOTE} convocatorias por petición.` }
  }
  if (descartados !== undefined && (!Array.isArray(descartados) || descartados.length > MAX_DESCARTADOS_POR_LOTE)) {
    return { ok: false, error: `«descartados», si se envía, debe ser una lista de como máximo ${MAX_DESCARTADOS_POR_LOTE}.` }
  }
  const lista = (descartados ?? []).map(validarDescarte).filter((d): d is DescarteEntrante => d !== null)
  if (convocatorias.length === 0 && lista.length === 0) {
    return { ok: false, error: 'El lote no trae convocatorias ni descartados.' }
  }

  return { ok: true, lote: lote.trim(), convocatorias, descartados: lista }
}

const recortar = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null
  const t = v.trim().slice(0, max)
  return t === '' ? null : t
}

/** Un descartado de Make: motivo del catálogo (si no, «otro») y textos recortados. */
export function validarDescarte(item: unknown): DescarteEntrante | null {
  if (!esObjeto(item)) return null
  const motivoCrudo = typeof item.motivo === 'string' ? item.motivo.trim().toLowerCase() : ''
  const motivo = MOTIVOS_DESCARTE_MAKE.has(motivoCrudo) ? motivoCrudo : 'otro'
  const titulo = recortar(item.titulo, MAX_TITULO)
  const url = recortar(item.url, MAX_URL)
  if (!titulo && !url) return null
  const detalle = recortar(item.detalle, 300) ?? (motivo === 'otro' && motivoCrudo ? motivoCrudo.slice(0, 100) : null)
  return { titulo, url, motivo, detalle }
}

function textoAcotado(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim()
  return t.length >= 1 && t.length <= max ? t : null
}

function opcional(v: unknown, max: number): { ok: true; valor: string | null } | { ok: false } {
  if (v === undefined || v === null || (typeof v === 'string' && v.trim() === '')) return { ok: true, valor: null }
  const t = textoAcotado(v, max)
  return t === null ? { ok: false } : { ok: true, valor: t }
}

/** Solo https, sin espacios y con host: es lo que admite calls_url_bases_https. */
export function esUrlHttps(v: string): boolean {
  if (v.length > MAX_URL || /\s/.test(v)) return false
  try {
    const u = new URL(v)
    return u.protocol === 'https:' && u.hostname !== ''
  } catch {
    return false
  }
}

/** YYYY-MM-DD que además existe en el calendario (nada de 2026-02-30). */
export function esFechaValida(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const [a, m, d] = v.split('-').map(Number)
  const f = new Date(Date.UTC(a, m - 1, d))
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d
}

/** Los lotes de la Base de Datos Nacional de Subvenciones (España) siguen exigiendo fecha límite. */
export const esLoteBdns = (lote: string): boolean => lote.trim().startsWith('BDNS-')

/**
 * Una convocatoria del lote. Si falla, solo esa se marca como inválida.
 * `lote` decide si la fecha es obligatoria: en «BDNS-» sí; en el resto puede
 * faltar (ausente, null o vacía) y la convocatoria queda «plazo por confirmar».
 * Una fecha enviada pero mal formada es inválida en cualquier lote.
 */
export function validarConvocatoria(item: unknown, lote: string = ''): ConvocatoriaValidada {
  if (!esObjeto(item)) return { ok: false, motivo: 'La convocatoria no es un objeto.' }

  const titulo = textoAcotado(item.titulo, MAX_TITULO)
  if (!titulo) return { ok: false, motivo: `titulo: obligatorio, de 1 a ${MAX_TITULO} caracteres.` }

  const resumen = textoAcotado(item.resumen, MAX_RESUMEN)
  if (!resumen) return { ok: false, motivo: `resumen: obligatorio, de 1 a ${MAX_RESUMEN} caracteres.` }

  const categoria = typeof item.categoria === 'string' ? item.categoria.trim().toLowerCase() : ''
  if (!CATEGORIAS_DE_MAKE.has(categoria)) {
    return { ok: false, motivo: 'categoria: debe ser festival, premio, residencia, beca, ayuda o casting.' }
  }

  const pais = typeof item.pais_code === 'string' ? item.pais_code.trim().toUpperCase() : ''
  if (!PAISES_NOTICIAS.has(pais)) return { ok: false, motivo: 'pais_code: no es uno de los 20 países del ámbito.' }

  const ciudad = opcional(item.ciudad, MAX_CIUDAD)
  if (!ciudad.ok) return { ok: false, motivo: `ciudad: si se envía, de 1 a ${MAX_CIUDAD} caracteres.` }

  const entidad = textoAcotado(item.entidad_convocante, MAX_ENTIDAD)
  if (!entidad) return { ok: false, motivo: `entidad_convocante: obligatoria, de 1 a ${MAX_ENTIDAD} caracteres.` }

  const sinFecha = item.fecha_limite === undefined || item.fecha_limite === null
    || (typeof item.fecha_limite === 'string' && item.fecha_limite.trim() === '')
  const fecha = typeof item.fecha_limite === 'string' ? item.fecha_limite.trim() : ''
  if (sinFecha) {
    if (esLoteBdns(lote)) return { ok: false, motivo: 'fecha_limite: obligatoria, con formato YYYY-MM-DD.' }
  } else if (!esFechaValida(fecha)) {
    return { ok: false, motivo: 'fecha_limite: debe tener formato YYYY-MM-DD (o ir ausente/null si el plazo está por confirmar).' }
  }

  const dotacion = opcional(item.dotacion, MAX_DOTACION)
  if (!dotacion.ok) return { ok: false, motivo: `dotacion: si se envía, de 1 a ${MAX_DOTACION} caracteres.` }

  const url = typeof item.url_bases === 'string' ? item.url_bases.trim() : ''
  if (url === '') return { ok: false, motivo: 'url_bases: obligatoria (las bases oficiales).' }
  if (!esUrlHttps(url)) return { ok: false, motivo: 'url_bases: debe ser una URL https válida.' }

  const dominio = typeof item.fuente_dominio === 'string' ? normalizarDominio(item.fuente_dominio) : ''
  if (dominio === '') return { ok: false, motivo: 'fuente_dominio: obligatorio.' }

  return {
    ok: true,
    convocatoria: {
      titulo,
      resumen,
      categoria,
      pais_code: pais,
      ciudad: ciudad.valor,
      entidad_convocante: entidad,
      fecha_limite: sinFecha ? null : fecha,
      dotacion: dotacion.valor,
      url_bases: url,
      fuente_dominio: dominio,
    },
  }
}

/** Fecha de hoy en Madrid, como YYYY-MM-DD. */
export function hoyEnMadrid(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_HORARIA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora)
}

/** Vencida = la fecha límite es hoy o anterior, en hora de Madrid. */
export function estaVencida(fechaLimite: string, ahora: Date = new Date()): boolean {
  return fechaLimite <= hoyEnMadrid(ahora)
}

/**
 * La fecha límite se guarda como el último segundo de ese día en Madrid
 * (deadline es timestamptz). El desfase se calcula para esa fecha concreta,
 * así que respeta el horario de verano.
 */
export function finDelDiaEnMadrid(fechaLimite: string): string {
  const mediodia = new Date(`${fechaLimite}T12:00:00Z`)
  const zona = new Intl.DateTimeFormat('en-US', { timeZone: ZONA_HORARIA, timeZoneName: 'longOffset' })
    .formatToParts(mediodia)
    .find(p => p.type === 'timeZoneName')?.value ?? 'GMT+00:00'
  const desfase = zona === 'GMT' ? '+00:00' : zona.replace('GMT', '')
  return `${fechaLimite}T23:59:59${desfase}`
}

/** Dato de una convocatoria cualquiera, solo para la respuesta. */
export function urlDeEntrada(item: unknown): string | null {
  if (!esObjeto(item) || typeof item.url_bases !== 'string') return null
  return item.url_bases.trim().slice(0, MAX_URL)
}

/** Misma clave que url_bases_normalizada a partir de la forma que da noticias_normalizar_url. */
export function claveDeUrl(normalizada: string): string {
  return normalizada.replace(/^https?:\/\/(www\.)?/i, '')
}
