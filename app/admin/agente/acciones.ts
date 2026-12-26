'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { generarLlave } from '@/lib/agente/llaves'
import { esTipoAccion } from '@/lib/agente/catalogo'
import { notaEdicion } from '@/lib/agente/diferencias'
import { ejecutarAccion } from './ejecutar'

/**
 * Aprobar, rechazar y gestionar las llaves. Todo exige la sesión de una cuenta
 * con rol admin: el agente no tiene sesión y no llega aquí.
 */

async function sesionAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const sesion = supabase as unknown as SupabaseClient
  const { esAdmin } = await leerAcceso(sesion, user.id)
  return esAdmin ? { sesion, adminId: user.id } : null
}

const servicio = () => createServiceClient() as unknown as SupabaseClient

const refrescar = () => {
  revalidatePath('/admin')
  revalidatePath('/admin/agente')
}

export type Respuesta = { ok: boolean; texto: string }
const NO_ADMIN: Respuesta = { ok: false, texto: 'Solo administración.' }

/** Con `payload`, «Editar y aprobar»; sin él, «Aprobar y ejecutar». */
export async function aprobarPropuesta(id: string, payload?: Record<string, unknown>): Promise<Respuesta> {
  const a = await sesionAdmin()
  if (!a) return NO_ADMIN
  const s = servicio()
  // Si esta versión del panel no conoce la acción (una pantalla abierta antes
  // de publicar una versión nueva sigue llamando a la anterior), no se toca la
  // propuesta: sigue pendiente y basta con recargar y volver a aprobar.
  const { data: previa } = await s.from('agente_propuestas').select('tipo_accion').eq('id', id).eq('estado', 'pendiente').maybeSingle()
  const tipoPrevio = (previa as { tipo_accion: string } | null)?.tipo_accion
  if (tipoPrevio && !esTipoAccion(tipoPrevio)) {
    return { ok: false, texto: 'Esta pantalla es de una versión anterior del panel y no reconoce esta acción. Recarga la página y vuelve a aprobarla; la propuesta sigue pendiente.' }
  }
  // Se reclama antes de ejecutar: dos pulsaciones no la ejecutan dos veces.
  const { data, error } = await s.from('agente_propuestas')
    .update({ estado: 'aprobada', resuelta_por: a.adminId, resuelta_at: new Date().toISOString() })
    .eq('id', id).eq('estado', 'pendiente').select('tipo_accion, payload')
  if (error) return { ok: false, texto: error.message }
  const fila = (data as { tipo_accion: string; payload: Record<string, unknown> }[] | null)?.[0]
  if (!fila) return { ok: false, texto: 'Ya no estaba pendiente: recarga la página.' }

  const r = await ejecutarAccion(fila.tipo_accion, payload ?? fila.payload, { sesion: a.sesion, servicio: s, adminId: a.adminId, propuestaId: id })
  // Si se editó antes de aprobar, queda constancia de lo que propuso el agente.
  const texto = r.texto + (payload && r.ok ? notaEdicion(fila.payload ?? {}, r.payload) : '')
  const { error: e2 } = await s.from('agente_propuestas')
    .update({ estado: r.ok ? 'ejecutada' : 'fallida', resultado: texto.slice(0, 8000), ...(r.payload ? { payload: r.payload } : {}) })
    .eq('id', id)
  if (e2) console.error('agente: no se pudo cerrar la propuesta', id, e2.message)
  refrescar()
  return { ok: r.ok, texto }
}

export async function rechazarPropuesta(id: string, nota: string): Promise<Respuesta> {
  const a = await sesionAdmin()
  if (!a) return NO_ADMIN
  const limpia = nota.trim()
  if (!limpia) return { ok: false, texto: 'Escribe por qué la rechazas.' }
  if (limpia.length > 2000) return { ok: false, texto: 'La nota no puede pasar de 2000 caracteres.' }
  const { data, error } = await servicio().from('agente_propuestas')
    .update({ estado: 'rechazada', nota_renee: limpia, resuelta_por: a.adminId, resuelta_at: new Date().toISOString() })
    .eq('id', id).eq('estado', 'pendiente').select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'Ya no estaba pendiente: recarga la página.' }
  refrescar()
  return { ok: true, texto: 'Rechazada.' }
}

/** La llave completa solo viaja en esta respuesta; después ya no se puede recuperar. */
export async function crearLlave(nombre: string): Promise<{ llave: string } | { error: string }> {
  if (!(await sesionAdmin())) return { error: 'Solo administración.' }
  const limpio = nombre.trim() || 'Muse'
  if (limpio.length > 80) return { error: 'El nombre no puede pasar de 80 caracteres.' }
  const { llave, fila } = generarLlave()
  const { error } = await servicio().from('agente_llaves').insert({ nombre: limpio, ...fila })
  if (error) return { error: error.message }
  revalidatePath('/admin/agente')
  return { llave }
}

export async function revocarLlave(id: string): Promise<Respuesta> {
  if (!(await sesionAdmin())) return NO_ADMIN
  const { data, error } = await servicio().from('agente_llaves')
    .update({ revocada_at: new Date().toISOString() }).eq('id', id).is('revocada_at', null).select('id')
  if (error) return { ok: false, texto: error.message }
  if (!data?.length) return { ok: false, texto: 'Ya estaba revocada.' }
  revalidatePath('/admin/agente')
  return { ok: true, texto: 'Llave revocada.' }
}
