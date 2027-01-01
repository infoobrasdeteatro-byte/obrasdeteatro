'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { publicarBorrador } from '@/lib/redes/publicar'
import { NOMBRE_RED, esAutomatica, esEnlaceDeLaRed, filaBorrador, validarBorrador, type Borrador, type Red } from '@/lib/redes/publicaciones'

/**
 * Acciones del bloque Redes sociales. Solo administración: se comprueba el rol
 * con la sesión y se escribe con la clave de servicio.
 */

async function admin(): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  return esAdmin ? user.id : null
}

export type Respuesta = { ok: boolean; texto: string }
const NO_ADMIN: Respuesta = { ok: false, texto: 'Solo administración.' }
const servicio = () => createServiceClient() as unknown as SupabaseClient
const refrescar = () => { revalidatePath('/admin/redes'); revalidatePath('/admin') }

/** Crea un borrador nuevo desde el panel. */
export async function crearBorrador(b: Borrador): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  const problema = validarBorrador(b)
  if (problema) return { ok: false, texto: problema }
  const { error } = await servicio().from('redes_publicaciones').insert({ ...filaBorrador(b), origen: 'panel' })
  if (error) return { ok: false, texto: error.message }
  refrescar()
  return { ok: true, texto: 'Borrador creado: revísalo abajo antes de aprobarlo.' }
}

/** Guarda los cambios de un borrador que aún no se ha publicado. */
async function guardar(id: string, b: Borrador, estados: string[]): Promise<Respuesta> {
  const problema = validarBorrador(b)
  if (problema) return { ok: false, texto: problema }
  const { data, error } = await servicio().from('redes_publicaciones')
    .update(filaBorrador(b)).eq('id', id).in('estado', estados).select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'Esta publicación ya no se puede editar: recarga la página.' }
  return { ok: true, texto: 'Cambios guardados.' }
}

export async function guardarBorrador(id: string, b: Borrador): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  const r = await guardar(id, b, ['pendiente', 'error', 'aprobada'])
  if (r.ok) refrescar()
  return r
}

/**
 * Instagram y Facebook: guarda el texto y el medio exactos que se han visto en
 * la vista previa y publica una sola vez. `confirmaNoDuplicada`: para volver a
 * aprobar una que quedó «sin confirmar».
 */
export async function aprobarYPublicar(id: string, b: Borrador, confirmaNoDuplicada = false): Promise<Respuesta> {
  const quien = await admin()
  if (!quien) return NO_ADMIN
  if (!esAutomatica(b.red)) return { ok: false, texto: `${NOMBRE_RED[b.red as Red] ?? 'Esta red'} se publica a mano.` }
  const g = await guardar(id, b, ['pendiente', 'error'])
  if (!g.ok) return g
  const r = await publicarBorrador(servicio(), id, quien, confirmaNoDuplicada)
  refrescar()
  return r
}

/** Threads, WhatsApp y X: aprobada = lista para copiar y publicar a mano. */
export async function aprobarManual(id: string, b: Borrador): Promise<Respuesta> {
  const quien = await admin()
  if (!quien) return NO_ADMIN
  if (esAutomatica(b.red)) return { ok: false, texto: 'Instagram y Facebook se publican con «Aprobar y publicar».' }
  const g = await guardar(id, b, ['pendiente'])
  if (!g.ok) return g
  const { data, error } = await servicio().from('redes_publicaciones')
    .update({ estado: 'aprobada', aprobada_por: quien, aprobada_at: new Date().toISOString() })
    .eq('id', id).eq('estado', 'pendiente').select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'Esta publicación ya no se puede aprobar: recarga la página.' }
  refrescar()
  return { ok: true, texto: 'Aprobada. Está en "Listas para publicar a mano": ábrela con el botón, publícala y pulsa "Ya está publicada" pegando el enlace.' }
}

/**
 * Marca como publicada una que se publicó a mano (aprobada) o que quedó en
 * error pero sí está en la red. El enlace es opcional y tiene que ser de esa red.
 */
export async function marcarPublicada(id: string, enlace: string): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  const s = servicio()
  const { data: fila } = await s.from('redes_publicaciones').select('red').eq('id', id).maybeSingle()
  if (!fila) return { ok: false, texto: 'La publicación ya no existe.' }
  const red = (fila as { red: Red }).red
  const url = enlace.trim()
  if (url && !esEnlaceDeLaRed(red, url)) return { ok: false, texto: `El enlace tiene que ser de ${NOMBRE_RED[red]} (https).` }
  const { data, error } = await s.from('redes_publicaciones')
    .update({ estado: 'publicada', publicada_at: new Date().toISOString(), publicacion_url: url || null, error: null })
    .eq('id', id).in('estado', ['aprobada', 'error']).select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'Solo se puede marcar una aprobada o una en error.' }
  refrescar()
  return { ok: true, texto: 'Marcada como publicada.' }
}

export async function cambiarEstado(id: string, accion: 'descartar' | 'reabrir'): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  const desde = accion === 'descartar' ? ['pendiente', 'aprobada', 'error'] : ['descartada']
  const { data, error } = await servicio().from('redes_publicaciones')
    .update(accion === 'descartar' ? { estado: 'descartada' } : { estado: 'pendiente', aprobada_por: null, aprobada_at: null })
    .eq('id', id).in('estado', desde).select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'No se pudo cambiar: recarga la página.' }
  refrescar()
  return { ok: true, texto: accion === 'descartar' ? 'Descartada.' : 'Vuelve a estar por revisar.' }
}
