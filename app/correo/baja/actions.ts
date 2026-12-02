'use server'

import { redirect } from 'next/navigation'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase/service'
import { darDeBajaCorreo, verificarTokenBajaCorreo } from '@/lib/correo/bajas'

/** POST del botón de /correo/baja. Es lo único que da de baja desde esa página. */
export async function confirmarBajaCorreo(formData: FormData): Promise<void> {
  const t = String(formData.get('t') ?? '')
  if (!verificarTokenBajaCorreo(t)) redirect('/correo/baja?resultado=token_invalido')
  const r = await darDeBajaCorreo(createServiceClient() as unknown as SupabaseClient, t)
  redirect(`/correo/baja?t=${encodeURIComponent(t)}&resultado=${r.estado}`)
}
