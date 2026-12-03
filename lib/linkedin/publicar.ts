/**
 * Publicación en LinkedIn (solo servidor, clave de servicio).
 *
 * Cada mañana el cron toma lo aprobado cuya fecha prevista ya ha llegado, lo
 * marca «publicando» (así dos ejecuciones no lo publican dos veces) y lanza el
 * escenario de Make «LinkedIn · Publicar en la página ObrasDeTeatro®» con el
 * texto, la imagen y el texto alternativo. Después lee el estado de esa
 * ejecución: si Make la da por buena, «publicada» (con el enlace si el
 * escenario lo devuelve); si falla o no se puede confirmar, «error», y se
 * avisa por correo.
 *
 * La clave de Make es MAKE_API_TOKEN (la misma del panel): para esto necesita
 * además el permiso scenarios:run.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { MAKE_API } from '@/lib/admin/make'
import { enviarAviso, htmlFallo } from './correo'
import { ESCENARIO_LINKEDIN_POR_DEFECTO, IMAGEN_POR_DEFECTO, enlacePublicacion, fechaCanaria, type Publicacion } from './publicaciones'

const TIEMPO_MAX_RUN_MS = 30_000
/** No se empieza otra publicación pasado este tiempo (la función tiene 60 s): queda para el día siguiente. */
const PRESUPUESTO_MS = 20_000
const TIEMPO_MAX_ESTADO_MS = 8_000
const ESPERAS_ESTADO_MS = [0, 4_000, 8_000]

export function escenarioLinkedin(): number {
  const v = Number(process.env.LINKEDIN_MAKE_SCENARIO_ID)
  return Number.isInteger(v) && v > 0 ? v : ESCENARIO_LINKEDIN_POR_DEFECTO
}

export type ResultadoMake =
  | { ok: true; ejecucion: string; enlace: string | null }
  | { ok: false; ejecucion: string | null; error: string }

type Opciones = { token?: string; fetcher?: typeof fetch; escenario?: number; esperar?: (ms: number) => Promise<void>; reloj?: () => number }

const dormir = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

/** Estado de una ejecución: 'ok', 'error', o null si aún no ha terminado o no se puede leer. */
function estadoEjecucion(cuerpo: unknown): { estado: 'ok' | 'error' | null; mensaje: string | null } {
  const o = (cuerpo && typeof cuerpo === 'object' ? ((cuerpo as Record<string, unknown>).execution ?? cuerpo) : {}) as Record<string, unknown>
  const status = o.status
  const display = typeof o.displayStatus === 'string' ? o.displayStatus.toUpperCase() : ''
  const err = o.error && typeof o.error === 'object' ? (o.error as Record<string, unknown>).message : null
  const mensaje = typeof err === 'string' ? err : null
  if (status === 1 || display === 'SUCCESS') return { estado: 'ok', mensaje }
  if (status === 3 || display === 'ERROR') return { estado: 'error', mensaje }
  return { estado: null, mensaje }
}

/** Lanza el escenario con los datos de la publicación y espera su resultado. Nunca lanza. */
export async function publicarEnMake(
  p: Pick<Publicacion, 'texto' | 'imagen_url' | 'texto_alternativo'>,
  { token = process.env.MAKE_API_TOKEN, fetcher = fetch, escenario = escenarioLinkedin(), esperar = dormir }: Opciones = {},
): Promise<ResultadoMake> {
  if (!token?.trim()) return { ok: false, ejecucion: null, error: 'Falta MAKE_API_TOKEN.' }
  const cabeceras = { Authorization: `Token ${token}`, accept: 'application/json', 'Content-Type': 'application/json' }

  let ejecucion: string | null = null
  let salidas: unknown = null
  try {
    const r = await fetcher(`${MAKE_API}/scenarios/${escenario}/run`, {
      method: 'POST',
      headers: cabeceras,
      body: JSON.stringify({
        responsive: true,
        data: { texto: p.texto, imagen_url: p.imagen_url || IMAGEN_POR_DEFECTO, texto_alternativo: p.texto_alternativo ?? '' },
      }),
      signal: AbortSignal.timeout(TIEMPO_MAX_RUN_MS),
      cache: 'no-store',
    })
    const cuerpo = await r.json().catch(() => null) as Record<string, unknown> | null
    if (!r.ok) {
      const detalle = typeof cuerpo?.message === 'string' ? cuerpo.message : typeof cuerpo?.detail === 'string' ? cuerpo.detail : ''
      const motivo = r.status === 401 || r.status === 403 ? 'Make rechazó la clave (¿le falta el permiso scenarios:run?)' : `Make respondió ${r.status}`
      return { ok: false, ejecucion: null, error: detalle ? `${motivo}: ${detalle}` : `${motivo}.` }
    }
    const res = (cuerpo?.result ?? cuerpo ?? {}) as Record<string, unknown>
    ejecucion = typeof res.executionId === 'string' ? res.executionId : null
    salidas = res.outputs ?? null
  } catch (e) {
    const tiempo = e instanceof Error && e.name === 'TimeoutError'
    return { ok: false, ejecucion: null, error: tiempo ? 'Make no respondió a tiempo: comprueba en LinkedIn si se publicó.' : `No se pudo llamar a Make: ${e instanceof Error ? e.message : e}` }
  }
  if (!ejecucion) return { ok: false, ejecucion: null, error: 'Make no devolvió el identificador de la ejecución.' }

  // Confirmación: el estado de esa ejecución.
  let ultimo: { estado: 'ok' | 'error' | null; mensaje: string | null } = { estado: null, mensaje: null }
  for (const ms of ESPERAS_ESTADO_MS) {
    if (ms) await esperar(ms)
    try {
      const r = await fetcher(`${MAKE_API}/scenarios/${escenario}/executions/${encodeURIComponent(ejecucion)}`, {
        headers: cabeceras, signal: AbortSignal.timeout(TIEMPO_MAX_ESTADO_MS), cache: 'no-store',
      })
      if (r.ok) ultimo = estadoEjecucion(await r.json().catch(() => null))
    } catch { /* se reintenta */ }
    if (ultimo.estado) break
  }
  if (ultimo.estado === 'ok') return { ok: true, ejecucion, enlace: enlacePublicacion(salidas) }
  if (ultimo.estado === 'error') return { ok: false, ejecucion, error: `El escenario de Make falló${ultimo.mensaje ? `: ${ultimo.mensaje}` : '.'}` }
  return { ok: false, ejecucion, error: 'Make no confirmó el resultado: comprueba en LinkedIn si se publicó antes de reintentar.' }
}

export type ResumenPublicacion = { publicadas: number; errores: { id: string; titulo: string; error: string }[]; aviso: string | null }

/** Publica lo aprobado cuya fecha ya ha llegado. `soloId`: solo esa (publicación de prueba desde el panel). */
export async function publicarAprobadas(supabase: SupabaseClient, ahora: Date, opciones: Opciones & { soloId?: string } = {}): Promise<ResumenPublicacion> {
  let q = supabase.from('linkedin_publicaciones')
    .select('id, tipo, titulo, texto, imagen_url, texto_alternativo, fecha_prevista, intentos')
    .eq('estado', 'aprobada')
  q = opciones.soloId ? q.eq('id', opciones.soloId) : q.lte('fecha_prevista', fechaCanaria(ahora))
  const { data, error } = await q.order('fecha_prevista', { ascending: true }).limit(10)
  if (error) throw new Error(`linkedin: no se pudieron leer las aprobadas: ${error.message}`)

  const resumen: ResumenPublicacion = { publicadas: 0, errores: [], aviso: null }
  const fallidas: (Pick<Publicacion, 'tipo' | 'titulo' | 'fecha_prevista'> & { error: string })[] = []

  const reloj = opciones.reloj ?? Date.now
  const inicio = reloj()
  for (const p of (data ?? []) as (Pick<Publicacion, 'id' | 'tipo' | 'titulo' | 'texto' | 'imagen_url' | 'texto_alternativo' | 'fecha_prevista' | 'intentos'>)[]) {
    if (reloj() - inicio > PRESUPUESTO_MS) break
    // Se reserva: si otra ejecución ya la tomó, no se toca.
    const { data: reservada, error: e1 } = await supabase.from('linkedin_publicaciones')
      .update({ estado: 'publicando', intentos: p.intentos + 1, error: null })
      .eq('id', p.id).eq('estado', 'aprobada').select('id')
    if (e1 || !reservada?.length) continue

    const r = await publicarEnMake(p, opciones)
    const cambios = r.ok
      ? { estado: 'publicada', publicada_at: new Date().toISOString(), publicacion_url: r.enlace, make_ejecucion: r.ejecucion, error: null }
      : { estado: 'error', make_ejecucion: r.ejecucion, error: r.error.slice(0, 500) }
    const { error: e2 } = await supabase.from('linkedin_publicaciones').update(cambios).eq('id', p.id)
    if (e2) console.error('linkedin: no se pudo guardar el resultado:', e2.message)

    if (r.ok) resumen.publicadas++
    else {
      resumen.errores.push({ id: p.id, titulo: p.titulo, error: r.error })
      fallidas.push({ tipo: p.tipo, titulo: p.titulo, fecha_prevista: p.fecha_prevista, error: r.error })
    }
  }

  if (fallidas.length) {
    const envio = await enviarAviso(
      fallidas.length === 1 ? 'LinkedIn: no se pudo publicar' : `LinkedIn: no se pudieron publicar ${fallidas.length}`,
      htmlFallo(fallidas),
      opciones.fetcher,
    )
    if (!envio.ok) resumen.aviso = envio.error
  }
  return resumen
}
