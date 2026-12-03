import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/service'
import { cronAutorizado } from '@/lib/linkedin/cron'
import { enviarAviso, htmlLoteListo } from '@/lib/linkedin/correo'
import { prepararLote } from '@/lib/linkedin/preparar'

/**
 * GET /api/cron/linkedin-preparar — lote semanal de borradores para LinkedIn.
 *
 * Lo llama el cron de Vercel los lunes a las 07:00 UTC (vercel.json). Prepara
 * 2 borradores con contenido real de la plataforma y, si hay lote nuevo, avisa
 * a hola@ con enlace directo a /admin/linkedin. No publica nada.
 */
export const maxDuration = 60

export async function GET(req: NextRequest) {
  if (!cronAutorizado(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const r = await prepararLote(createServiceClient(), new Date())
    if (r.tipo !== 'creado') return NextResponse.json(r)
    const envio = await enviarAviso(
      `LinkedIn: ${r.filas.length} ${r.filas.length === 1 ? 'borrador listo' : 'borradores listos'} para revisar`,
      htmlLoteListo(r.filas),
    )
    if (!envio.ok) console.error('cron/linkedin-preparar: no se pudo avisar:', envio.error)
    return NextResponse.json({ ...r, aviso: envio.ok ? 'enviado' : envio.error })
  } catch (e) {
    console.error('cron/linkedin-preparar:', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
