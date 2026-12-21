/**
 * Llaves del agente. La llave en claro solo existe al generarla (se enseña una
 * vez) y en cada petición del agente; en la base solo está su SHA-256.
 */

import { createHash, randomBytes } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

export const PREFIJO_LLAVE = 'odt_agente_'
export const DIAS_VIGENCIA = 90
export const LLAMADAS_POR_MINUTO = 60

export const hashLlave = (llave: string) => createHash('sha256').update(llave, 'utf8').digest('hex')

export function generarLlave(ahora: Date = new Date()) {
  const llave = PREFIJO_LLAVE + randomBytes(32).toString('base64url')
  return {
    llave,
    fila: {
      prefijo: llave.slice(0, PREFIJO_LLAVE.length + 6),
      hash: hashLlave(llave),
      creada_at: ahora.toISOString(),
      caduca_at: new Date(ahora.getTime() + DIAS_VIGENCIA * 86_400_000).toISOString(),
    },
  }
}

export type Llave = { id: string; caduca_at: string; revocada_at: string | null }

export type Autenticacion =
  | { ok: true; llaveId: string }
  | { ok: false; status: 401 | 500; motivo: 'ausente' | 'invalida' | 'revocada' | 'caducada' | 'error'; llaveId?: string }

/** «Authorization: Bearer <llave>» contra los hashes guardados. */
export async function autenticar(cabecera: string | null, servicio: () => SupabaseClient, ahora: Date = new Date()): Promise<Autenticacion> {
  const m = cabecera?.match(/^Bearer ([A-Za-z0-9_-]{20,200})$/)
  if (!m) return { ok: false, status: 401, motivo: 'ausente' }
  if (!m[1].startsWith(PREFIJO_LLAVE)) return { ok: false, status: 401, motivo: 'invalida' }
  const { data, error } = await servicio().from('agente_llaves')
    .select('id, caduca_at, revocada_at').eq('hash', hashLlave(m[1])).maybeSingle()
  if (error) return { ok: false, status: 500, motivo: 'error' }
  const llave = data as Llave | null
  if (!llave) return { ok: false, status: 401, motivo: 'invalida' }
  if (llave.revocada_at) return { ok: false, status: 401, motivo: 'revocada', llaveId: llave.id }
  if (Date.parse(llave.caduca_at) <= ahora.getTime()) return { ok: false, status: 401, motivo: 'caducada', llaveId: llave.id }
  return { ok: true, llaveId: llave.id }
}
