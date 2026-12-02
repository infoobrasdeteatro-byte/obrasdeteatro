import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase/service'
import { darDeBajaCorreo, verificarTokenBajaCorreo } from '@/lib/correo/bajas'

/**
 * POST /api/correo/baja?t=<token> — baja de un clic de un tipo de
 * recordatorio, desde el cliente de correo (RFC 8058, cabeceras
 * List-Unsubscribe y List-Unsubscribe-Post). Sin sesión: decide el token.
 *
 * Solo POST: un GET (lo que hacen los antivirus al abrir enlaces) no da de
 * baja a nadie. El enlace del cuerpo del correo va a /correo/baja, una
 * página con un botón.
 */
export async function POST(req: NextRequest) {
  const t = new URL(req.url).searchParams.get('t')
  // El token se comprueba antes de tocar la base.
  if (!verificarTokenBajaCorreo(t)) return NextResponse.json({ error: 'Enlace no válido' }, { status: 400 })
  const r = await darDeBajaCorreo(createServiceClient() as unknown as SupabaseClient, t)
  if (r.estado === 'token_invalido') return NextResponse.json({ error: 'Enlace no válido' }, { status: 400 })
  if (r.estado === 'error') return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  return NextResponse.json({ baja: true, tipo: r.tipo })
}
