import { createHmac, timingSafeEqual } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Bajas de los recordatorios, por tipo (migración 20261203090000_correos_bajas).
 *
 * Cada recordatorio lleva un enlace de baja en el pie y la cabecera
 * List-Unsubscribe con baja de un clic (RFC 8058). La baja solo afecta a ese
 * tipo: nunca a los correos necesarios de la cuenta (confirmación del
 * registro, contraseña, reclamación de ficha), que no consultan esta tabla.
 *
 * El token identifica perfil y tipo, no caduca (un enlace de un correo
 * antiguo tiene que seguir funcionando) y está firmado con HMAC-SHA256:
 * BAJAS_CORREO_SECRET o, si no existe, ALERTAS_CONVOCATORIAS_SECRET (ya en
 * producción). Cambiar ese secreto invalida los enlaces de baja ya enviados.
 */
export const TIPOS_BAJA = ['perfil_incompleto', 'confirmar_cuenta', 'elenco', 'embajadores'] as const
export type TipoBaja = (typeof TIPOS_BAJA)[number]

export const SITIO_BAJAS = 'https://www.obrasdeteatro.com'

/** Qué deja de recibir quien se da de baja (para la página y el pie del correo). */
export const QUE_DEJA_DE_RECIBIR: Record<TipoBaja, string> = {
  perfil_incompleto: 'los recordatorios para completar tu perfil',
  confirmar_cuenta: 'los recordatorios para confirmar tu cuenta',
  elenco: 'los avisos de puntos y recompensas del Elenco Fundador',
  embajadores: 'los avisos de puntos y recompensas de Embajadores de Escena',
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PROPOSITO = 'baja-correo'

const esTipo = (v: string): v is TipoBaja => (TIPOS_BAJA as readonly string[]).includes(v)

function clave(): string | null {
  const s = process.env.BAJAS_CORREO_SECRET || process.env.ALERTAS_CONVOCATORIAS_SECRET
  return s && s.length > 0 ? s : null
}

const firmar = (datos: string, k: string) => createHmac('sha256', k).update(`${PROPOSITO}:${datos}`, 'utf8').digest('base64url')

export function crearTokenBajaCorreo(profileId: string, tipo: TipoBaja): string | null {
  const k = clave()
  if (!k || !UUID.test(profileId)) return null
  const datos = Buffer.from(`${tipo}:${profileId}`, 'utf8').toString('base64url')
  return `${datos}.${firmar(datos, k)}`
}

/** Perfil y tipo si el token es auténtico; null en cualquier otro caso. Nunca lanza. */
export function verificarTokenBajaCorreo(token: string | null | undefined): { profileId: string; tipo: TipoBaja } | null {
  const k = clave()
  if (!k || typeof token !== 'string' || token.length > 400) return null
  const [datos, firma, ...resto] = token.split('.')
  if (!datos || !firma || resto.length > 0) return null
  const esperada = Buffer.from(firmar(datos, k), 'utf8')
  const recibida = Buffer.from(firma, 'utf8')
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null
  const [tipo, profileId, ...mas] = Buffer.from(datos, 'base64url').toString('utf8').split(':')
  if (mas.length > 0 || !tipo || !esTipo(tipo) || !profileId || !UUID.test(profileId)) return null
  return { profileId, tipo }
}

/** Página con un botón (los antivirus abren enlaces: abrirla no da de baja). */
export const enlaceBajaCorreo = (token: string) => `${SITIO_BAJAS}/correo/baja?t=${encodeURIComponent(token)}`
/** Baja de un clic desde el cliente de correo (POST). */
export const enlaceBajaCorreoUnClic = (token: string) => `${SITIO_BAJAS}/api/correo/baja?t=${encodeURIComponent(token)}`

export type BajaEnCorreo = {
  /** Para la petición a Resend. */
  headers: Record<string, string>
  html: string
  texto: string
}

/** Cabeceras y pie de baja de un recordatorio; null si no hay secreto para firmar (entonces sale sin ellas). */
export function bajaParaCorreo(profileId: string, tipo: TipoBaja): BajaEnCorreo | null {
  const token = crearTokenBajaCorreo(profileId, tipo)
  if (!token) return null
  const pagina = enlaceBajaCorreo(token)
  const que = QUE_DEJA_DE_RECIBIR[tipo]
  return {
    headers: {
      'List-Unsubscribe': `<${enlaceBajaCorreoUnClic(token)}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
    html: `<div style="max-width:560px;margin:0 auto;padding:14px 16px 24px;text-align:center;"><p style="margin:0;font-family:Arial,sans-serif;font-size:12px;color:#6b7280;line-height:1.5;">¿No quieres recibir ${que}? <a href="${pagina}" style="color:#6b7280;">Darte de baja</a>. Los correos necesarios de tu cuenta te seguirán llegando.</p></div>`,
    texto: `¿No quieres recibir ${que}? Darte de baja: ${pagina}\nLos correos necesarios de tu cuenta te seguirán llegando.`,
  }
}

/** Mete el pie de baja justo antes del cierre del cuerpo del HTML. */
export function conPieDeBaja(html: string, baja: BajaEnCorreo | null): string {
  if (!baja) return html
  const i = html.lastIndexOf('</body>')
  return i === -1 ? html + baja.html : html.slice(0, i) + baja.html + html.slice(i)
}

/** Perfiles dados de baja de un tipo. Lanza si no se puede leer: mejor no enviar que escribir a quien se dio de baja. */
export async function perfilesDeBaja(servicio: SupabaseClient, tipo: TipoBaja): Promise<Set<string>> {
  const { data, error } = await servicio.from('correos_bajas').select('profile_id').eq('tipo', tipo)
  if (error) throw new Error(`bajas: no se pudieron leer las bajas de «${tipo}»: ${error.message}`)
  return new Set(((data ?? []) as { profile_id: string }[]).map(r => r.profile_id))
}

export type ResultadoBajaCorreo = { estado: 'hecha'; tipo: TipoBaja } | { estado: 'token_invalido' } | { estado: 'error' }

/** Apunta la baja del token. Idempotente: si ya estaba, también 'hecha'. */
export async function darDeBajaCorreo(servicio: SupabaseClient, token: string | null | undefined): Promise<ResultadoBajaCorreo> {
  const t = verificarTokenBajaCorreo(token)
  if (!t) return { estado: 'token_invalido' }
  const { error } = await servicio.from('correos_bajas')
    .upsert({ profile_id: t.profileId, tipo: t.tipo }, { onConflict: 'profile_id,tipo', ignoreDuplicates: true })
  if (error) {
    console.error('bajas: no se pudo apuntar la baja:', error.message)
    return { estado: 'error' }
  }
  return { estado: 'hecha', tipo: t.tipo }
}
