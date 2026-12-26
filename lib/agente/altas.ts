/**
 * Altas de convocatorias y castings propuestas por el agente. Se validan dos
 * veces con estas mismas reglas: al crear la propuesta (para no dejar en la
 * bandeja una propuesta incompleta o repetida) y al ejecutarla tras la
 * aprobación de Renee (porque entre una cosa y otra puede vencer el plazo o
 * entrar la misma convocatoria por otra vía).
 *
 * Mismas reglas que /api/convocatorias/import, con una diferencia: aquí la
 * fecha límite es obligatoria y tiene que ser futura.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { claveDeUrl, estaVencida, validarConvocatoria, type ConvocatoriaEntrante } from '@/lib/convocatorias/importacion'

export const TIPOS_ALTA = ['crear_convocatoria', 'crear_casting'] as const
export type TipoAlta = (typeof TIPOS_ALTA)[number]
export const esTipoAlta = (t: string): t is TipoAlta => (TIPOS_ALTA as readonly string[]).includes(t)

/** Lote con el que quedan marcadas en `calls` las altas del agente. */
export const loteAgente = (hoy: string) => `AGENTE-${hoy}`

type Datos = Record<string, unknown>

function dominioDe(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./i, '') } catch { return '' }
}

/** Los parámetros de la herramienta, en la forma que valida la importación. */
export function entradaAlta(tipo: TipoAlta, d: Datos): Record<string, unknown> {
  const url = typeof d.url_bases === 'string' ? d.url_bases.trim() : ''
  return {
    titulo: d.titulo,
    resumen: d.descripcion,
    categoria: tipo === 'crear_casting' ? 'casting' : d.categoria,
    pais_code: d.pais_code,
    ciudad: d.ciudad ?? null,
    entidad_convocante: tipo === 'crear_casting' ? d.compania : d.entidad_convocante,
    fecha_limite: d.fecha_limite,
    dotacion: d.dotacion ?? null,
    url_bases: url,
    fuente_dominio: dominioDe(url),
  }
}

export type AltaValidada = { ok: true; convocatoria: ConvocatoriaEntrante & { fecha_limite: string } } | { ok: false; error: string }

/** Formato y fecha: sin tocar la base de datos. */
export function validarAlta(tipo: TipoAlta, d: Datos, ahora: Date = new Date()): AltaValidada {
  const entrada = entradaAlta(tipo, d)
  if (typeof entrada.fecha_limite !== 'string' || entrada.fecha_limite.trim() === '') {
    return { ok: false, error: 'Falta «fecha_limite» (AAAA-MM-DD): no se propone ninguna convocatoria ni casting sin plazo confirmado.' }
  }
  const v = validarConvocatoria(entrada)
  if (!v.ok) return { ok: false, error: v.motivo }
  const c = v.convocatoria
  if (c.fecha_limite === null) return { ok: false, error: 'Falta «fecha_limite» (AAAA-MM-DD).' }
  if (estaVencida(c.fecha_limite, ahora)) return { ok: false, error: 'La fecha límite es hoy o ya ha pasado (hora de Madrid): solo se proponen convocatorias abiertas.' }
  return { ok: true, convocatoria: { ...c, fecha_limite: c.fecha_limite } }
}

/**
 * Posible duplicada: misma URL de bases (normalizada como el índice
 * calls_url_bases_redaccion_unica) o mismo título y entidad, ya en la web o
 * pendiente en la bandeja. Devuelve el aviso, o null si no hay nada parecido.
 */
export async function buscarDuplicada(
  s: SupabaseClient, c: { titulo: string; entidad_convocante: string; url_bases: string }, excluirPropuesta?: string,
): Promise<string | null> {
  const { data: normalizada } = await s.rpc('noticias_normalizar_url', { p_url: c.url_bases })
  if (typeof normalizada === 'string') {
    const { data } = await s.from('calls').select('id, title, estado').eq('url_bases_normalizada', claveDeUrl(normalizada)).limit(1).maybeSingle()
    const f = data as { id: string; title: string; estado: string } | null
    if (f) return `Posible duplicada: ya existe «${f.title}» (${f.estado}, id ${f.id}) con las mismas bases.`
  }

  const { data: mismaEntidad } = await s.from('calls').select('id, title, estado').ilike('entidad_convocante', c.entidad_convocante.replace(/[\\%_]/g, '\\$&')).limit(200)
  const titulo = c.titulo.trim().toLowerCase()
  const igual = ((mismaEntidad ?? []) as { id: string; title: string; estado: string }[]).find(f => f.title.trim().toLowerCase() === titulo)
  if (igual) return `Posible duplicada: ya existe «${igual.title}» (${igual.estado}, id ${igual.id}) de la misma entidad.`

  const { data: pendientes } = await s.from('agente_propuestas').select('id, payload')
    .eq('estado', 'pendiente').in('tipo_accion', [...TIPOS_ALTA]).limit(200)
  const repetida = ((pendientes ?? []) as { id: string; payload: Datos }[]).find(p => p.id !== excluirPropuesta && (
    String(p.payload.url_bases ?? '').trim() === c.url_bases
    || (String(p.payload.titulo ?? '').trim().toLowerCase() === titulo
      && String(p.payload.entidad_convocante ?? p.payload.compania ?? '').trim().toLowerCase() === c.entidad_convocante.trim().toLowerCase())))
  if (repetida) return `Posible duplicada: ya hay una propuesta pendiente igual en la bandeja (id ${repetida.id}).`
  return null
}
