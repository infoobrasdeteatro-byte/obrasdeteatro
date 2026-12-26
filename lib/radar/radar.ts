/**
 * Fuentes y radar: vocabulario, validación y antiduplicados. Lo usan las
 * herramientas del agente (proponer, ejecutar y registrar revisión) y la
 * página /admin/radar. La tabla es radar_fuentes (solo servidor).
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { PAISES_NOTICIAS } from '@/lib/noticias/importacion'

export const TIPOS = ['convocatoria', 'casting', 'festival', 'noticia', 'mixta'] as const
export const PERMISOS = ['sin_confirmar', 'permitido', 'colaborador', 'solo_radar', 'no_contactar'] as const
export const PRIORIDADES = ['alta', 'media', 'baja'] as const
export const RESULTADOS = ['sin_novedades', 'novedades', 'error', 'no_accesible'] as const

/** Permisos que piden especial cuidado: se marcan en el panel. */
export const PERMISOS_SIN_CONTACTO: ReadonlySet<string> = new Set(['solo_radar', 'no_contactar'])

export const COLUMNAS = 'id, nombre, tipo, pais_code, ciudad, url_oficial, url_revision, canal_contacto, contacto_publico, permiso, frecuencia_dias, prioridad, activa, notas, ultima_revision, proxima_revision, ultimo_resultado, ultimo_resumen, created_at, updated_at'

export type Fuente = {
  id: string; nombre: string; tipo: string; pais_code: string; ciudad: string | null; url_oficial: string; url_revision: string | null
  canal_contacto: string | null; contacto_publico: string | null; permiso: string; frecuencia_dias: number; prioridad: string
  activa: boolean; notas: string | null; ultima_revision: string | null; proxima_revision: string; ultimo_resultado: string | null
  ultimo_resumen: string | null; created_at: string; updated_at: string
}

type Datos = Record<string, unknown>

const esHttps = (v: unknown) => {
  if (typeof v !== 'string') return false
  try { return new URL(v.trim()).protocol === 'https:' } catch { return false }
}

/** Misma clave que la columna generada radar_fuentes.url_clave. */
export function claveUrl(url: string): string {
  return url.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/+$/, '').toLowerCase()
}

/**
 * Comprueba los campos que vienen (en una edición, solo los que cambian).
 * Devuelve los datos normalizados o el error.
 */
export function validarFuente(d: Datos, edicion = false): { datos: Datos } | { error: string } {
  const out: Datos = { ...d }
  if (!edicion || d.url_oficial !== undefined) {
    if (!esHttps(d.url_oficial)) return { error: '«url_oficial» es obligatoria y debe empezar por https://.' }
    out.url_oficial = String(d.url_oficial).trim()
  }
  if (d.url_revision !== undefined && d.url_revision !== '') {
    if (!esHttps(d.url_revision)) return { error: '«url_revision», si se indica, debe empezar por https://.' }
    out.url_revision = String(d.url_revision).trim()
  }
  if (!edicion || d.pais_code !== undefined) {
    const pais = String(d.pais_code ?? '').trim().toUpperCase()
    if (!PAISES_NOTICIAS.has(pais)) return { error: '«pais_code» debe ser uno de los 20 países del ámbito.' }
    out.pais_code = pais
  }
  if (!edicion || d.frecuencia_dias !== undefined) {
    if (!Number.isInteger(d.frecuencia_dias) || (d.frecuencia_dias as number) < 1) return { error: '«frecuencia_dias» es obligatoria y debe ser mayor que cero.' }
  }
  return { datos: out }
}

/** Posible duplicada: misma URL oficial y mismo tipo, ya creada o pendiente en la bandeja. */
export async function buscarDuplicadaFuente(
  s: SupabaseClient, url: string, tipo: string, o: { excluirFuente?: string; excluirPropuesta?: string } = {},
): Promise<string | null> {
  const clave = claveUrl(url)
  const { data } = await s.from('radar_fuentes').select('id, nombre').eq('tipo', tipo).eq('url_clave', clave).limit(1).maybeSingle()
  const f = data as { id: string; nombre: string } | null
  if (f && f.id !== o.excluirFuente) return `Posible duplicada: ya existe la fuente «${f.nombre}» (id ${f.id}) con la misma URL oficial y el mismo tipo.`

  const { data: pendientes } = await s.from('agente_propuestas').select('id, payload')
    .eq('estado', 'pendiente').eq('tipo_accion', 'crear_fuente_radar').limit(200)
  const igual = ((pendientes ?? []) as { id: string; payload: Datos }[])
    .find(p => p.id !== o.excluirPropuesta && p.payload.tipo === tipo && claveUrl(String(p.payload.url_oficial ?? '')) === clave)
  if (igual) return `Posible duplicada: ya hay una propuesta pendiente para esa fuente (id ${igual.id}).`
  return null
}

/** Fecha AAAA-MM-DD más n días (en UTC, sin horas). */
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return d.toISOString().slice(0, 10)
}

export const esFecha = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v)

/** Hoy en Madrid, AAAA-MM-DD. */
export const hoy = (ahora: Date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora)

/** «cada día», «cada 2 días»… */
export const cadaDias = (n: number) => (n === 1 ? 'cada día' : `cada ${n} días`)

/**
 * Al cambiar la frecuencia de una fuente ya revisada, la próxima revisión se
 * recalcula desde la última con la frecuencia nueva (si queda en el pasado, la
 * fuente pasa a estar vencida). Sin revisión previa o sin cambio de
 * frecuencia, no se toca. Devuelve la fecha nueva o undefined.
 */
export function proximaTrasCambio(
  actual: { frecuencia_dias?: number; ultima_revision?: string | null }, nueva: number | undefined,
): string | undefined {
  if (nueva === undefined || nueva === actual.frecuencia_dias || !actual.ultima_revision) return undefined
  return sumarDias(actual.ultima_revision, nueva)
}

const RANGO_PRIORIDAD: Record<string, number> = { alta: 0, media: 1, baja: 2 }

/** Orden del radar: primero la próxima revisión más antigua; a igual fecha, la prioridad más alta. */
export function ordenarFuentes<T extends { proxima_revision: string; prioridad: string }>(filas: T[]): T[] {
  return [...filas].sort((a, b) => a.proxima_revision.localeCompare(b.proxima_revision)
    || (RANGO_PRIORIDAD[a.prioridad] ?? 9) - (RANGO_PRIORIDAD[b.prioridad] ?? 9))
}
