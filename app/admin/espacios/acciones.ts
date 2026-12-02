'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { correoReclamacionAprobada, enviarCorreoResponsable } from '@/lib/espacios/correo-responsable'

export type ResultadoResolver =
  | { ok: true; resuelta_at: string | null; correo: 'enviado' | 'fallido' | 'sin_email' | null }
  | { error: string }

/**
 * Aprueba o rechaza una reclamación de ficha.
 *
 * El cambio se hace con la sesión de quien resuelve: la política «Moderación
 * gestiona reclamaciones» decide si puede, y el trigger
 * espacios_reclamaciones_aprobar pasa el espacio a su responsable. Solo si
 * se aprueba, se avisa por correo a la persona con el enlace a su ficha; al
 * rechazar no se envía nada. El correo no deshace la decisión si falla.
 */
export async function resolverReclamacion(id: string, estado: 'aprobada' | 'rechazada'): Promise<ResultadoResolver> {
  if (estado !== 'aprobada' && estado !== 'rechazada') return { error: 'Estado no válido.' }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Inicia sesión.' }

  const { data, error } = await supabase
    .from('espacios_reclamaciones')
    .update({ estado })
    .eq('id', id)
    .eq('estado', 'pendiente')
    .select('id, resuelta_at, espacio_id, profile_id')
  if (error) return { error: error.message }
  const fila = data?.[0]
  if (!fila) return { error: 'Ya no estaba pendiente: recarga la página.' }

  // La ficha pasa a «verificada»: que lo muestre sin esperar a la caché.
  revalidateTag('espacios')
  revalidatePath('/admin/espacios')

  if (estado !== 'aprobada') return { ok: true, resuelta_at: fila.resuelta_at, correo: null }

  const servicio = createServiceClient()
  const [{ data: perfil }, { data: espacio }] = await Promise.all([
    servicio.from('profiles').select('email, nombre, nombre_artistico').eq('id', fila.profile_id).maybeSingle(),
    servicio.from('espacios_escenicos').select('nombre, slug').eq('id', fila.espacio_id).maybeSingle(),
  ])
  const para = perfil?.email?.trim()
  if (!para || !espacio) return { ok: true, resuelta_at: fila.resuelta_at, correo: 'sin_email' }

  const envio = await enviarCorreoResponsable(para, correoReclamacionAprobada({
    para,
    nombre: perfil?.nombre_artistico?.trim() || perfil?.nombre?.trim() || '',
    espacioNombre: espacio.nombre,
    espacioSlug: espacio.slug,
  }))
  if (!envio.ok) console.error('espacios/reclamaciones: aviso de aprobación no enviado:', envio.error)
  return { ok: true, resuelta_at: fila.resuelta_at, correo: envio.ok ? 'enviado' : 'fallido' }
}
