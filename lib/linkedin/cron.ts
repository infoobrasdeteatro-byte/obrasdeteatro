import { createHash, timingSafeEqual } from 'node:crypto'

/** Vercel envía `Authorization: Bearer <CRON_SECRET>`; sin la variable, nada pasa. */
export function cronAutorizado(cabecera: string | null): boolean {
  const secreto = process.env.CRON_SECRET
  if (!secreto || !cabecera) return false
  const a = createHash('sha256').update(cabecera, 'utf8').digest()
  const b = createHash('sha256').update(`Bearer ${secreto}`, 'utf8').digest()
  return timingSafeEqual(a, b)
}
