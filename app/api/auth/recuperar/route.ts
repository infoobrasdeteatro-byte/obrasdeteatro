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
 * POST /api/auth/recuperar — pide el correo de «restablecer contraseña».
 *
 * Antes lo pedía el navegador directamente a Supabase; ahora pasa por aquí
 * para poder comprobar Cloudflare Turnstile y limitar a 3 por hora desde la
 * misma conexión. El cliente de Supabase del servidor deja en la respuesta
 * la cookie del flujo PKCE, así que el enlace del correo se canjea igual que
 * antes en /auth/callback/recovery (en el mismo navegador; si no, sirve el
 * token_hash del correo).
 *
 * Responde igual exista o no la cuenta, y también pasado el límite.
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

  const limite = await registrarIntento(createServiceClient() as unknown as SupabaseClient, 'auth-recuperar', ip)
  if (limite === 'error') {
    return NextResponse.json({ ok: false, code: 'error', message: 'No se pudo enviar. Inténtalo de nuevo en unos minutos.' }, { status: 500 })
  }
  if (limite === 'lleno') return NextResponse.json({ ok: true })

  const origin = new URL(req.url).origin
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback/recovery` })
  if (error && /rate limit|security purposes|only request this after/i.test(error.message)) {
    return NextResponse.json({ ok: false, code: 'espera', message: translateAuthError(error.message, error.code) }, { status: 429 })
  }
  if (error) console.error('auth/recuperar:', error.message)
  return NextResponse.json({ ok: true })
}
