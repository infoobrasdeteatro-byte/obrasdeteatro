import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { cronAutorizado } from '@/lib/linkedin/cron'
import { publicarAprobadas } from '@/lib/linkedin/publicar'

/**
 * GET /api/cron/linkedin-publicar — publica en LinkedIn lo aprobado.
 *
 * Lo llama el cron de Vercel cada día a las 09:30 UTC (vercel.json): 09:30 en
 * Canarias en invierno, 10:30 en verano. Solo publica lo que administración
 * aprobó y cuya fecha prevista ya ha llegado; los fallos quedan en «error» y
 * se avisan por correo. Si una mañana hay más de una y no da tiempo, las
 * demás salen al día siguiente.
 */
export const maxDuration = 60

export async function GET(req: NextRequest) {
  if (!cronAutorizado(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const r = await publicarAprobadas(createServiceClient(), new Date())
    return NextResponse.json({ publicadas: r.publicadas, errores: r.errores.length, aviso: r.aviso })
  } catch (e) {
    console.error('cron/linkedin-publicar:', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
