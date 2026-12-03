'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { leerAcceso } from '@/lib/admin/acceso'
import { ESTADOS, literalLike, type EstadoCorreo } from '@/lib/correo/presentacion'
import { dominioDe, normalizarPatron, reglaQueAplica, type Categoria } from '@/lib/correo/clasificacion'

/**
 * Acciones de /admin/correo. Todas con la sesión de quien las pide: la RLS
 * (es_admin()) y los permisos por columna de correos_entrantes son la
 * seguridad; la comprobación de rol de aquí solo da un mensaje claro.
 * Quién y cuándo atendió un correo lo pone el trigger.
 */

type Resultado = { ok: true } | { error: string }

async function sesionAdmin(): Promise<SupabaseClient | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Inicia sesión.' }
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) return { error: 'Solo administración puede gestionar el correo.' }
  return supabase as unknown as SupabaseClient
}

async function actualizar(id: string, cambios: Record<string, unknown>): Promise<Resultado> {
  const s = await sesionAdmin()
  if ('error' in s) return s
  const { data, error } = await s.from('correos_entrantes').update(cambios).eq('id', id).select('id')
  if (error) return { error: `No se pudo guardar: ${error.message}` }
  if (!data?.length) return { error: 'Correo no encontrado.' }
  revalidatePath('/admin/correo')
  revalidatePath('/admin')
  return { ok: true }
}

export async function cambiarEstado(id: string, estado: EstadoCorreo): Promise<Resultado> {
  if (!ESTADOS.includes(estado)) return { error: 'Estado no válido.' }
  return actualizar(id, { estado })
}

/** Al abrir un correo nuevo: pasa a leído (si ya no es nuevo, no hace nada). */
export async function marcarLeido(id: string): Promise<Resultado> {
  const s = await sesionAdmin()
  if ('error' in s) return s
  const { error } = await s.from('correos_entrantes').update({ estado: 'leido' }).eq('id', id).eq('estado', 'nuevo')
  if (error) return { error: error.message }
  revalidatePath('/admin')
  return { ok: true }
}

/** Cambio a mano: queda marcado para que ninguna reclasificación automática lo toque. */
export async function cambiarCategoria(id: string, categoria: 'persona' | 'servicio'): Promise<Resultado> {
  if (categoria !== 'persona' && categoria !== 'servicio') return { error: 'Categoría no válida.' }
  return actualizar(id, { categoria, categoria_manual: true, senales: [] })
}

export async function guardarNota(id: string, nota: string): Promise<Resultado> {
  const limpia = nota.trim()
  if (limpia.length > 4000) return { error: 'La nota no puede pasar de 4000 caracteres.' }
  return actualizar(id, { nota_interna: limpia || null })
}

// ── En bloque ───────────────────────────────────────────────────────────────

/** Como mucho, los que caben en una página de la bandeja (10 × 100). */
const MAX_EN_BLOQUE = 1000

type ResultadoN = { ok: true; n: number } | { error: string }

const idsValidos = (ids: string[]) => [...new Set(ids)].filter(id => /^[0-9a-f-]{36}$/i.test(id)).slice(0, MAX_EN_BLOQUE)

function revalidar() {
  revalidatePath('/admin/correo')
  revalidatePath('/admin')
}

/** Marcar atendidos o archivar varios a la vez. */
export async function cambiarEstadoVarios(ids: string[], estado: EstadoCorreo): Promise<ResultadoN> {
  if (!ESTADOS.includes(estado)) return { error: 'Estado no válido.' }
  const lista = idsValidos(ids)
  if (!lista.length) return { error: 'No hay ningún correo seleccionado.' }
  const s = await sesionAdmin()
  if ('error' in s) return s
  const { data, error } = await s.from('correos_entrantes').update({ estado }).in('id', lista).select('id')
  if (error) return { error: `No se pudo guardar: ${error.message}` }
  revalidar()
  return { ok: true, n: data?.length ?? 0 }
}

/**
 * Borra copias del panel. Solo la copia guardada aquí: el original sigue en
 * hola@ (Arsys) o en Gmail. La RLS solo deja borrar a administración.
 */
export async function eliminarVarios(ids: string[]): Promise<ResultadoN> {
  const lista = idsValidos(ids)
  if (!lista.length) return { error: 'No hay ningún correo seleccionado.' }
  const s = await sesionAdmin()
  if ('error' in s) return s
  const { data, error } = await s.from('correos_entrantes').delete().in('id', lista).select('id')
  if (error) return { error: `No se pudo eliminar: ${error.message}` }
  revalidar()
  return { ok: true, n: data?.length ?? 0 }
}


/** Archiva todos los correos (no archivados) de un remitente. */
export async function archivarRemitente(email: string): Promise<ResultadoN> {
  const remitente = email.trim().toLowerCase()
  if (!remitente.includes('@')) return { error: 'Remitente no válido.' }
  const s = await sesionAdmin()
  if ('error' in s) return s
  const { data, error } = await s.from('correos_entrantes').update({ estado: 'archivado' })
    .ilike('remitente_email', literalLike(remitente)).neq('estado', 'archivado').select('id')
  if (error) return { error: `No se pudo archivar: ${error.message}` }
  revalidar()
  return { ok: true, n: data?.length ?? 0 }
}

/**
 * Marca un remitente (la dirección o todo su dominio) como servicio o
 * persona: sus próximos correos se clasifican solos, y los ya guardados se
 * reclasifican (salvo los que se cambiaron a mano uno por uno).
 */
export async function marcarRemitente(email: string, alcance: 'direccion' | 'dominio', categoria: Categoria): Promise<ResultadoN> {
  if (categoria !== 'persona' && categoria !== 'servicio') return { error: 'Categoría no válida.' }
  const patron = normalizarPatron(alcance === 'dominio' ? dominioDe(email) : email)
  if (!patron) return { error: 'Remitente no válido.' }
  const s = await sesionAdmin()
  if ('error' in s) return s

  // Si ya había una regla para ese patrón, se sustituye.
  const { error: e1 } = await s.from('correo_remitentes').delete().eq('patron', patron)
  if (e1) return { error: `No se pudo guardar: ${e1.message}` }
  const { error: e2 } = await s.from('correo_remitentes').insert({ patron, categoria })
  if (e2) return { error: `No se pudo guardar: ${e2.message}` }

  // Los ya guardados: candidatos por LIKE y comprobación exacta con la misma regla que el webhook.
  const { data: reglas } = await s.from('correo_remitentes').select('patron, categoria')
  const { data: candidatos, error: e3 } = await s.from('correos_entrantes').select('id, remitente_email')
    .ilike('remitente_email', alcance === 'dominio' ? `%${literalLike(patron)}` : literalLike(patron))
    .eq('categoria_manual', false).limit(5000)
  if (e3) return { error: `Regla guardada, pero no se pudieron reclasificar los ya recibidos: ${e3.message}` }
  const ids = (candidatos ?? [])
    .filter(c => c.remitente_email && reglaQueAplica(c.remitente_email.toLowerCase(), (reglas ?? []) as { patron: string; categoria: Categoria }[])?.patron === patron)
    .map(c => c.id as string)
  let n = 0
  if (ids.length) {
    const { data, error } = await s.from('correos_entrantes').update({ categoria, senales: [`regla:${patron}`] }).in('id', ids).select('id')
    if (error) return { error: `Regla guardada, pero no se pudieron reclasificar los ya recibidos: ${error.message}` }
    n = data?.length ?? 0
  }
  revalidar()
  return { ok: true, n }
}

/** Quita una regla de remitente (los correos ya clasificados no cambian). */
export async function quitarRegla(id: string): Promise<Resultado> {
  const s = await sesionAdmin()
  if ('error' in s) return s
  const { error } = await s.from('correo_remitentes').delete().eq('id', id)
  if (error) return { error: `No se pudo quitar: ${error.message}` }
  revalidatePath('/admin/correo')
  return { ok: true }
}
