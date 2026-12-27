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
import { ESCENARIO_LINKEDIN_POR_DEFECTO, IMAGEN_POR_DEFECTO, PREFIJO_SIN_CONFIRMAR, enlacePublicacion, fechaCanaria, type Publicacion } from './publicaciones'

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
  | { ok: true; ejecucion: string; enlace: string | null; aviso: string | null }
  /** sinConfirmar: Make pudo haber publicado igualmente (no se sabe). */
  | { ok: false; ejecucion: string | null; error: string; sinConfirmar: boolean }

type Opciones = {
  token?: string; fetcher?: typeof fetch; escenario?: number; esperar?: (ms: number) => Promise<void>; reloj?: () => number
  /** Para otros escenarios (redes sociales): datos que se envían, red que se nombra en los mensajes y cómo leer el enlace. */
  datos?: Record<string, unknown>; donde?: string; leerEnlace?: (salidas: unknown) => string | null
}

const dormir = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

export type EstadoEjecucion = 'ok' | 'aviso' | 'error' | null

/**
 * Estado de una ejecución de Make, venga como venga. La documentación usa dos
 * formas: «Get scenario execution details» da `status` en texto (RUNNING,
 * SUCCESS, WARNING, ERROR, PAUSED) y «Run a scenario» lo da como 1, 2 o 3
 * (éxito, aviso, error), en número o en texto. Los registros añaden
 * `displayStatus`. RUNNING, PAUSED o nada: null (todavía no se sabe).
 */
export function leerEstado(valor: unknown): EstadoEjecucion {
  const v = typeof valor === 'number' ? String(valor) : typeof valor === 'string' ? valor.trim().toUpperCase() : ''
  if (v === '1' || v === 'SUCCESS') return 'ok'
  if (v === '2' || v === 'WARNING') return 'aviso'
  if (v === '3' || v === 'ERROR') return 'error'
  return null
}

/** Estado, salidas y mensaje de error de un cuerpo de respuesta de Make. */
export function leerEjecucion(cuerpo: unknown): { estado: EstadoEjecucion; crudo: unknown; salidas: unknown; mensaje: string | null } {
  const raiz = cuerpo && typeof cuerpo === 'object' ? cuerpo as Record<string, unknown> : {}
  const o = (raiz.execution && typeof raiz.execution === 'object' ? raiz.execution : raiz.result && typeof raiz.result === 'object' ? raiz.result : raiz) as Record<string, unknown>
  const estado = leerEstado(o.status) ?? leerEstado(o.displayStatus)
  const err = o.error && typeof o.error === 'object' ? (o.error as Record<string, unknown>).message : null
  return { estado, crudo: o.status ?? o.displayStatus ?? null, salidas: o.outputs ?? null, mensaje: typeof err === 'string' ? err : null }
}

/**
 * Lanza el escenario con los datos de la publicación y espera su resultado.
 * Nunca lanza. Con `responsive: true` Make espera a que termine (hasta 40 s) y
 * devuelve `executionId` y `status`: es la primera confirmación. Las salidas
 * (el `urn`) solo vienen en el detalle de la ejecución, que se pide después;
 * si no hay `status`, ese detalle es también la confirmación.
 */
export async function publicarEnMake(
  p: Pick<Publicacion, 'texto' | 'imagen_url' | 'texto_alternativo'>,
  { token = process.env.MAKE_API_TOKEN, fetcher = fetch, escenario = escenarioLinkedin(), esperar = dormir, datos, donde = 'LinkedIn', leerEnlace = enlacePublicacion }: Opciones = {},
): Promise<ResultadoMake> {
  if (!token?.trim()) return { ok: false, ejecucion: null, error: 'Falta MAKE_API_TOKEN.', sinConfirmar: false }
  const cabeceras = { Authorization: `Token ${token}`, accept: 'application/json', 'Content-Type': 'application/json' }
  const sinConfirmar = (error: string, ejecucion: string | null): ResultadoMake =>
    ({ ok: false, ejecucion, error: `${PREFIJO_SIN_CONFIRMAR}${error}`, sinConfirmar: true })

  let ejecucion: string | null = null
  let delRun: ReturnType<typeof leerEjecucion>
  try {
    const r = await fetcher(`${MAKE_API}/scenarios/${escenario}/run`, {
      method: 'POST',
      headers: cabeceras,
      body: JSON.stringify({
        responsive: true,
        data: datos ?? { texto: p.texto, imagen_url: p.imagen_url || IMAGEN_POR_DEFECTO, texto_alternativo: p.texto_alternativo ?? '' },
      }),
      signal: AbortSignal.timeout(TIEMPO_MAX_RUN_MS),
      cache: 'no-store',
    })
    const cuerpo = await r.json().catch(() => null) as Record<string, unknown> | null
    if (!r.ok) {
      const detalle = typeof cuerpo?.message === 'string' ? cuerpo.message : typeof cuerpo?.detail === 'string' ? cuerpo.detail : ''
      const motivo = r.status === 401 || r.status === 403 ? 'Make rechazó la clave (¿le falta el permiso scenarios:run?)' : `Make respondió ${r.status}`
      // Con un 4xx Make no llegó a lanzar nada; un 5xx o un time out de Make puede haberlo lanzado.
      const texto = detalle ? `${motivo}: ${detalle}` : `${motivo}.`
      if (r.status >= 500) {
        console.error(`linkedin/make: «ejecutar» respondió HTTP ${r.status}; no se sabe si se publicó.`)
        return sinConfirmar(`${texto} Comprueba en ${donde} si se publicó.`, null)
      }
      return { ok: false, ejecucion: null, error: texto, sinConfirmar: false }
    }
    const res = (cuerpo?.result ?? cuerpo ?? {}) as Record<string, unknown>
    ejecucion = typeof res.executionId === 'string' ? res.executionId : null
    delRun = leerEjecucion(res)
  } catch (e) {
    const tiempo = e instanceof Error && e.name === 'TimeoutError'
    console.error(`linkedin/make: «ejecutar» falló (${tiempo ? 'tiempo agotado' : e instanceof Error ? e.message : e}); no se sabe si se publicó.`)
    return sinConfirmar(tiempo ? `Make no respondió a tiempo. Comprueba en ${donde} si se publicó.` : `No se pudo llamar a Make (${e instanceof Error ? e.message : e}). Comprueba en ${donde} si se publicó.`, null)
  }
  if (!ejecucion) {
    console.error('linkedin/make: «ejecutar» respondió sin executionId.')
    return sinConfirmar(`Make no devolvió el identificador de la ejecución. Comprueba en ${donde} si se publicó.`, null)
  }
  if (delRun.estado === 'error') {
    return { ok: false, ejecucion, error: `El escenario de Make falló${delRun.mensaje ? `: ${delRun.mensaje}` : '.'}`, sinConfirmar: false }
  }

  // Detalle de la ejecución: confirma (si «ejecutar» no trajo estado) y trae el urn.
  let detalle = { estado: null as EstadoEjecucion, crudo: null as unknown, salidas: null as unknown, mensaje: null as string | null }
  let http: number | string = 'sin respuesta'
  for (const ms of ESPERAS_ESTADO_MS) {
    if (ms) await esperar(ms)
    try {
      const r = await fetcher(`${MAKE_API}/scenarios/${escenario}/executions/${encodeURIComponent(ejecucion)}`, {
        headers: cabeceras, signal: AbortSignal.timeout(TIEMPO_MAX_ESTADO_MS), cache: 'no-store',
      })
      http = r.status
      if (r.ok) detalle = leerEjecucion(await r.json().catch(() => null))
    } catch (e) {
      http = e instanceof Error ? e.message : String(e)
    }
    if (detalle.estado) break
  }

  const estado = delRun.estado ?? detalle.estado
  const enlace = leerEnlace(detalle.salidas) ?? leerEnlace(delRun.salidas)
  if (estado === 'ok' || estado === 'aviso') {
    if (!enlace) console.error(`linkedin/make: ejecución ${ejecucion} confirmada sin urn (detalle: HTTP ${http}, estado ${JSON.stringify(detalle.crudo)}).`)
    const aviso = estado === 'aviso' ? `Make terminó con avisos${detalle.mensaje ?? delRun.mensaje ? `: ${detalle.mensaje ?? delRun.mensaje}` : '.'}` : null
    return { ok: true, ejecucion, enlace, aviso }
  }
  if (estado === 'error') return { ok: false, ejecucion, error: `El escenario de Make falló${detalle.mensaje ? `: ${detalle.mensaje}` : '.'}`, sinConfirmar: false }
  console.error(`linkedin/make: no se pudo confirmar la ejecución ${ejecucion}: «ejecutar» sin estado (${JSON.stringify(delRun.crudo)}), detalle HTTP ${http}, estado ${JSON.stringify(detalle.crudo)}.`)
  return sinConfirmar(`Make no confirmó el resultado. Comprueba en ${donde} si se publicó antes de volver a aprobarla.`, ejecucion)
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
      // Con avisos de Make se da por publicada y el aviso queda en «error» para verlo en el panel.
      ? { estado: 'publicada', publicada_at: new Date().toISOString(), publicacion_url: r.enlace, make_ejecucion: r.ejecucion, error: r.aviso }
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
