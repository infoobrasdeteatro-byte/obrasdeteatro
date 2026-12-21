import { NextRequest, NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase/service'
import { atender } from '@/lib/agente/mcp'

/**
 * Endpoint MCP del agente (Streamable HTTP), con «Authorization: Bearer
 * <llave>». Sin cabeceras CORS. Ver lib/agente/mcp.ts.
 */
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  const longitud = Number(req.headers.get('content-length'))
  const r = await atender(
    {
      autorizacion: req.headers.get('authorization'),
      origen: req.headers.get('origin'),
      ip: req.headers.get('x-forwarded-for')?.split(',')[0].trim().slice(0, 64) || null,
      cuerpo: () => req.text(),
      longitud: Number.isFinite(longitud) && longitud > 0 ? longitud : null,
    },
    () => createServiceClient() as unknown as SupabaseClient,
  )
  const headers = { 'cache-control': 'no-store', ...(r.status === 401 ? { 'www-authenticate': 'Bearer' } : {}) }
  return r.cuerpo === null
    ? new NextResponse(null, { status: r.status, headers })
    : NextResponse.json(r.cuerpo, { status: r.status, headers })
}

/** Sin flujo SSE ni sesiones que cerrar. */
const noAdmitido = () => new NextResponse(null, { status: 405, headers: { allow: 'POST' } })
export const GET = noAdmitido
export const DELETE = noAdmitido
