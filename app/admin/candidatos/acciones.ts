'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { MAX_SELECCION, ORIGEN_BLOQUE, validarEdicion } from '@/lib/candidatos/candidatos'

/**
 * Cambios sobre los candidatos de captación. Solo administración: la tabla no
 * tiene acceso desde el cliente, así que se escribe con la clave de servicio
 * DESPUÉS de comprobar el rol admin de la sesión (moderación no entra).
 */

export type Respuesta = { ok: boolean; texto: string }
const NO_ADMIN: Respuesta = { ok: false, texto: 'Solo administración.' }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function esAdmin(): Promise<boolean> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false
  return (await leerAcceso(supabase as unknown as SupabaseClient, user.id)).esAdmin
}

const servicio = () => createServiceClient() as unknown as SupabaseClient
const refrescar = (id?: string) => {
  revalidatePath('/admin')
  revalidatePath('/admin/candidatos')
  if (id) revalidatePath(`/admin/candidatos/${id}`)
}

/** Estado, notas y próximo recordatorio de un candidato. */
export async function editarCandidato(id: string, cambios: unknown): Promise<Respuesta> {
  if (!(await esAdmin())) return NO_ADMIN
  if (!UUID.test(id)) return { ok: false, texto: 'Candidato no válido.' }
  const v = validarEdicion(cambios)
  if ('error' in v) return { ok: false, texto: v.error }
  const { data, error } = await servicio().from('agente_candidatos').update(v.datos).eq('id', id).select('id').maybeSingle()
  if (error) return { ok: false, texto: `No se pudo guardar: ${error.message}` }
  if (!data) return { ok: false, texto: 'Candidato no encontrado.' }
  refrescar(id)
  return { ok: true, texto: 'Guardado.' }
}

/**
 * Aprobar o descartar uno o varios. Solo toca a los que están en un estado de
 * origen válido (aprobar: solo «propuesto»; descartar: ni aceptados ni ya
 * descartados), así que un candidato avanzado no retrocede por un clic en bloque.
 */
export async function cambiarEstadoVarios(ids: string[], estado: 'aprobado' | 'descartado'): Promise<Respuesta> {
  if (!(await esAdmin())) return NO_ADMIN
  if (!Object.hasOwn(ORIGEN_BLOQUE, estado)) return { ok: false, texto: 'Estado no permitido en bloque.' }
  if (!Array.isArray(ids) || ids.length === 0) return { ok: false, texto: 'No hay candidatos seleccionados.' }
  if (ids.length > MAX_SELECCION) return { ok: false, texto: `Como máximo ${MAX_SELECCION} a la vez.` }
  if (ids.some(i => typeof i !== 'string' || !UUID.test(i))) return { ok: false, texto: 'Selección no válida.' }
  const unicos = [...new Set(ids)]
  const { data, error } = await servicio().from('agente_candidatos')
    .update({ estado }).in('id', unicos).in('estado', [...ORIGEN_BLOQUE[estado]]).select('id')
  if (error) return { ok: false, texto: `No se pudo guardar: ${error.message}` }
  const n = data?.length ?? 0
  refrescar()
  const omitidos = unicos.length - n
  const verbo = estado === 'aprobado' ? 'aprobados' : 'descartados'
  return { ok: n > 0, texto: n === 0 ? 'Ninguno estaba en un estado que permita el cambio.' : `${n} ${verbo}${omitidos ? `; ${omitidos} omitidos por su estado` : ''}.` }
}
