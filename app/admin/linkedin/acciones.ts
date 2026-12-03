'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { EDITABLES, fechaCanaria, validarEdicion, type Edicion, type Estado } from '@/lib/linkedin/publicaciones'
import { prepararLote } from '@/lib/linkedin/preparar'
import { publicarAprobadas } from '@/lib/linkedin/publicar'

/**
 * Acciones del bloque LinkedIn. Solo administración: se comprueba el rol con
 * la sesión y se escribe con la clave de servicio (la tabla no tiene
 * políticas de escritura para authenticated).
 */

async function admin(): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  return esAdmin ? user.id : null
}

type Respuesta = { ok: true; texto: string } | { ok: false; texto: string }
const NO_ADMIN: Respuesta = { ok: false, texto: 'Solo administración.' }

async function estadoActual(id: string): Promise<Estado | null> {
  const { data } = await createServiceClient().from('linkedin_publicaciones').select('estado').eq('id', id).maybeSingle()
  return (data?.estado as Estado | undefined) ?? null
}

/** Guarda la edición y, con `aprobar`, la deja aprobada para su fecha. */
export async function guardarPublicacion(id: string, e: Edicion, aprobar: boolean): Promise<Respuesta> {
  const quien = await admin()
  if (!quien) return NO_ADMIN
  const error = validarEdicion(e, fechaCanaria(new Date()))
  if (error) return { ok: false, texto: error }
  const estado = await estadoActual(id)
  if (!estado || !EDITABLES.has(estado)) return { ok: false, texto: 'Esta publicación ya no se puede editar.' }

  const cambios = {
    texto: e.texto.trim(),
    imagen_url: e.imagen_url.trim() || null,
    texto_alternativo: e.texto_alternativo.trim() || null,
    fecha_prevista: e.fecha_prevista,
    ...(aprobar ? { estado: 'aprobada', aprobada_por: quien, aprobada_at: new Date().toISOString(), error: null } : {}),
  }
  const { data, error: e2 } = await createServiceClient().from('linkedin_publicaciones')
    .update(cambios).eq('id', id).in('estado', [...EDITABLES]).select('id')
  if (e2) return { ok: false, texto: e2.message }
  if (!data?.length) return { ok: false, texto: 'Esta publicación ya no se puede editar.' }
  revalidatePath('/admin/linkedin')
  return { ok: true, texto: aprobar ? 'Aprobada: se publicará el día previsto, por la mañana.' : 'Cambios guardados.' }
}

/** Cambia el estado: descartar, volver a pendiente (descartada o error). */
export async function cambiarEstado(id: string, accion: 'descartar' | 'reabrir'): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  const desde = accion === 'descartar' ? ['pendiente', 'aprobada', 'error'] : ['descartada', 'error']
  const { data, error } = await createServiceClient().from('linkedin_publicaciones')
    .update(accion === 'descartar' ? { estado: 'descartada' } : { estado: 'pendiente', aprobada_por: null, aprobada_at: null })
    .eq('id', id).in('estado', desde).select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'No se pudo cambiar: el estado ya no es el que se veía.' }
  revalidatePath('/admin/linkedin')
  return { ok: true, texto: accion === 'descartar' ? 'Descartada.' : 'Vuelve a estar pendiente de revisión.' }
}

/** Prepara el lote de esta semana sin esperar al lunes (no envía correo). */
export async function prepararAhora(): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  try {
    const r = await prepararLote(createServiceClient(), new Date())
    revalidatePath('/admin/linkedin')
    if (r.tipo === 'ya_preparado') return { ok: false, texto: 'El lote de esta semana ya está preparado.' }
    if (r.tipo === 'sin_contenido') return { ok: false, texto: 'No hay contenido nuevo para preparar borradores.' }
    return { ok: true, texto: `${r.filas.length} ${r.filas.length === 1 ? 'borrador preparado' : 'borradores preparados'}.` }
  } catch (e) {
    return { ok: false, texto: e instanceof Error ? e.message : 'No se pudo preparar el lote.' }
  }
}

/** Publica ya una publicación aprobada (para la prueba real), sin esperar a su fecha. */
export async function publicarAhora(id: string): Promise<Respuesta> {
  if (!(await admin())) return NO_ADMIN
  try {
    const r = await publicarAprobadas(createServiceClient(), new Date(), { soloId: id })
    revalidatePath('/admin/linkedin')
    if (r.publicadas) return { ok: true, texto: 'Publicada en LinkedIn.' }
    if (r.errores.length) return { ok: false, texto: `No se publicó: ${r.errores[0].error}` }
    return { ok: false, texto: 'No se publicó: tiene que estar aprobada.' }
  } catch (e) {
    return { ok: false, texto: e instanceof Error ? e.message : 'No se pudo publicar.' }
  }
}
