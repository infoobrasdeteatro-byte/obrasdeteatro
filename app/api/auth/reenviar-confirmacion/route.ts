import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { translateAuthError } from '@/lib/auth-errors'
import { ipDeLaPeticion } from '@/lib/espacios/ip'
import { verificarTurnstile } from '@/lib/seguridad/turnstile'
import { registrarIntento } from '@/lib/seguridad/limite-ip'

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

/**
 * Envía un enlace de confirmación nuevo a una cuenta registrada que aún no ha
 * confirmado su correo (el del registro caduca). Usa el correo de
 * confirmación de Supabase de siempre, con la misma vuelta a /auth/callback.
 *
 * Antirrobots: Cloudflare Turnstile comprobado aquí y como mucho 3 envíos
 * por hora desde la misma conexión (lib/seguridad/limite-ip). Pasado el
 * límite se responde igual que si se hubiera enviado.
 *
 * Responde igual exista o no la cuenta (no revela qué correos están
 * registrados). Supabase limita los envíos por dirección; ese límite sí se
 * comunica, para que la persona sepa que debe esperar.
 */
export async function POST(req: NextRequest) {
  const cuerpo = await req.json().catch(() => ({})) as { email?: unknown; turnstile?: unknown }
  const email = typeof cuerpo.email === 'string' ? cuerpo.email.trim().toLowerCase() : ''
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return NextResponse.json({ ok: false, code: 'email_invalido', message: 'Escribe un correo válido.' }, { status: 400 })
  }

  const ip = ipDeLaPeticion(req.headers)
  if (!(await verificarTurnstile(cuerpo.turnstile, ip))) {
    return NextResponse.json({ ok: false, code: 'turnstile', message: 'No hemos podido comprobar que no eres un robot. Espera a que termine la verificación e inténtalo de nuevo.' }, { status: 400 })
  }

  const limite = await registrarIntento(createServiceClient() as unknown as SupabaseClient, 'auth-reenviar-confirmacion', ip)
  if (limite === 'error') {
    return NextResponse.json({ ok: false, code: 'error', message: 'No se pudo enviar. Inténtalo de nuevo en unos minutos.' }, { status: 500 })
  }
  if (limite === 'lleno') return NextResponse.json({ ok: true })

  const origin = new URL(req.url).origin
  const supabase = await createClient()
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  })

  if (error && /rate limit|security purposes|only request this after/i.test(error.message)) {
    return NextResponse.json({ ok: false, code: 'espera', message: translateAuthError(error.message, error.code) }, { status: 429 })
  }
  return NextResponse.json({ ok: true })
}
