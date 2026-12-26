import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/**
 * Versión publicada ahora mismo. El panel la compara con la versión con la que
 * se abrió: si no coinciden, la pantalla es antigua y debe recargarse antes de
 * aprobar nada (una pestaña vieja sigue llamando a la versión anterior).
 */
export function GET() {
  return NextResponse.json({ version: process.env.VERCEL_DEPLOYMENT_ID ?? null }, { headers: { 'Cache-Control': 'no-store' } })
}
