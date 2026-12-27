/**
 * Publicación de un borrador aprobado en Instagram o Facebook (solo servidor).
 *
 * Una sola vez por aprobación: se reserva el borrador («publicando»), se lanza
 * el escenario de Make «Redes · Publicar en Instagram y Facebook
 * ObrasDeTeatro®» y se guarda el resultado: «publicada» con el enlace final, o
 * «error» con el motivo. Nunca se reintenta solo. Si Make pudo haberla
 * publicado sin confirmarlo, queda «Sin confirmar» y volver a aprobarla exige
 * confirmar que no está ya publicada.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { publicarEnMake } from '@/lib/linkedin/publicar'
import { comprobarMedio } from './medios'
import { NOMBRE_RED, enlaceDeSalidas, esAutomatica, esSinConfirmar, type Formato, type Red } from './publicaciones'

/** Id del escenario de Make (variable REDES_MAKE_SCENARIO_ID). */
export function escenarioRedes(): number | null {
  const v = Number(process.env.REDES_MAKE_SCENARIO_ID)
  return Number.isInteger(v) && v > 0 ? v : null
}

type Fila = { id: string; red: Red; formato: Formato; texto: string; imagen_url: string | null; video_url: string | null; estado: string; error: string | null }
export type Resultado = { ok: boolean; texto: string }
type Opciones = { fetcher?: typeof fetch; token?: string; escenario?: number | null; esperar?: (ms: number) => Promise<void> }

export async function publicarBorrador(
  s: SupabaseClient, id: string, adminId: string, confirmaNoDuplicada: boolean, o: Opciones = {},
): Promise<Resultado> {
  const { data, error } = await s.from('redes_publicaciones')
    .select('id, red, formato, texto, imagen_url, video_url, estado, error').eq('id', id).maybeSingle()
  if (error) return { ok: false, texto: error.message }
  const p = data as Fila | null
  if (!p) return { ok: false, texto: 'La publicación ya no existe.' }
  if (!esAutomatica(p.red)) return { ok: false, texto: `${NOMBRE_RED[p.red]} se publica a mano.` }
  if (!['pendiente', 'error'].includes(p.estado)) return { ok: false, texto: 'Esta publicación ya no se puede aprobar: recarga la página.' }
  if (esSinConfirmar(p.error) && !confirmaNoDuplicada) {
    return { ok: false, texto: `Puede que ya esté publicada en ${NOMBRE_RED[p.red]}: compruébalo antes de volver a aprobarla.` }
  }
  const escenario = o.escenario === undefined ? escenarioRedes() : o.escenario
  if (!escenario) return { ok: false, texto: 'Falta configurar el escenario de Make (REDES_MAKE_SCENARIO_ID): no se ha publicado nada.' }

  const medio = await comprobarMedio(p.red, p.formato, p.formato === 'reel' ? p.video_url : p.imagen_url, o.fetcher)
  if (medio) return { ok: false, texto: `No se ha publicado: ${medio}` }

  // Reserva: si dos pulsaciones llegan a la vez, solo una la publica.
  const { data: reservada, error: e1 } = await s.from('redes_publicaciones')
    .update({ estado: 'publicando', aprobada_por: adminId, aprobada_at: new Date().toISOString(), error: null })
    .eq('id', id).in('estado', ['pendiente', 'error']).select('id')
  if (e1) return { ok: false, texto: e1.message }
  if (!reservada?.length) return { ok: false, texto: 'Esta publicación ya no se puede aprobar: recarga la página.' }

  const r = await publicarEnMake({ texto: p.texto, imagen_url: null, texto_alternativo: null }, {
    fetcher: o.fetcher, token: o.token, escenario, esperar: o.esperar, donde: NOMBRE_RED[p.red], leerEnlace: enlaceDeSalidas,
    datos: { red: p.red, formato: p.formato, texto: p.texto, imagen_url: p.imagen_url ?? '', video_url: p.video_url ?? '' },
  })
  const cambios = r.ok
    ? { estado: 'publicada', publicada_at: new Date().toISOString(), publicacion_url: r.enlace, make_ejecucion: r.ejecucion, error: r.aviso }
    : { estado: 'error', make_ejecucion: r.ejecucion, error: r.error.slice(0, 500) }
  const { error: e2 } = await s.from('redes_publicaciones').update(cambios).eq('id', id)
  if (e2) console.error('redes: no se pudo guardar el resultado', id, e2.message)

  if (!r.ok) return { ok: false, texto: `No se publicó: ${r.error}` }
  return { ok: true, texto: r.enlace ? `Publicada en ${NOMBRE_RED[p.red]}: ${r.enlace}` : `Publicada en ${NOMBRE_RED[p.red]} (Make no devolvió el enlace).` }
}
