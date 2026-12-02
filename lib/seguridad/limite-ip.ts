import { createHmac } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Límite por conexión para los formularios públicos que envían correo.
 *
 * Reutiliza la tabla y la función del límite de Proscenio
 * (boletin_altas_ip / boletin_registrar_alta_ip, migración 20261202130000):
 * cada formulario tiene su propio contador porque el hash de la IP lleva el
 * nombre del formulario (HMAC con un secreto del servidor; nunca se guarda
 * la IP). Así no hace falta otra tabla.
 */
export type AmbitoLimite = 'auth-reenviar-confirmacion' | 'auth-recuperar'

export const MAX_POR_IP_HORA = 3

export function hashIpAmbito(ambito: AmbitoLimite, ip: string, secreto: string | undefined = process.env.SUGERENCIAS_IP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY): string {
  if (!secreto) throw new Error('Falta SUGERENCIAS_IP_SECRET (o SUPABASE_SERVICE_ROLE_KEY) para el hash de la IP')
  return createHmac('sha256', secreto).update(`${ambito}:${ip}`).digest('hex')
}

/**
 * 'cabe': queda apuntado y se puede enviar; 'lleno': ya hay MAX_POR_IP_HORA
 * en la última hora; 'error': no se pudo comprobar (falla cerrado).
 */
export async function registrarIntento(servicio: SupabaseClient, ambito: AmbitoLimite, ip: string, maximo = MAX_POR_IP_HORA): Promise<'cabe' | 'lleno' | 'error'> {
  let hash: string
  try {
    hash = hashIpAmbito(ambito, ip)
  } catch (e) {
    console.error('limite-ip:', e instanceof Error ? e.message : e)
    return 'error'
  }
  const { data, error } = await servicio.rpc('boletin_registrar_alta_ip', { p_ip_hash: hash, p_maximo: maximo })
  if (error) {
    console.error(`limite-ip (${ambito}): no se pudo comprobar:`, error.message)
    return 'error'
  }
  return data === true ? 'cabe' : 'lleno'
}
