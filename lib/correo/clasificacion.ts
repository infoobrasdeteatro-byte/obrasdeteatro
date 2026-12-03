/**
 * Correo entrante: ¿lo escribió una persona o es un envío automático de un
 * servicio (aviso, boletín, recibo, notificación)?
 *
 * Se decide en este orden; la primera señal que aparece manda:
 *   1. Excepciones fijas que siempre son «persona» (p. ej. la verificación
 *      del reenvío de Gmail, que trae un código que hay que copiar).
 *   2. Remitentes que administración marcó a mano en /admin/correo (tabla
 *      correo_remitentes): una dirección exacta o un dominio entero, como
 *      «servicio» o como «persona».
 *   3. Remitentes del propio sistema (no-reply@, boletin@, hola@ de
 *      obrasdeteatro.com): restablecer contraseña, Proscenio, avisos…
 *   4. Cabeceras de envío masivo o automático: Auto-Submitted, Precedence
 *      (bulk, list, junk), List-Id, List-Unsubscribe.
 *   5. Dominios de servicios conocidos (con sus subdominios).
 *   6. Parte local típica de envíos automáticos: no-reply, notifications,
 *      newsletter, news, mailing, marketing, invoice, billing…
 *   7. Subdominio típico de plataformas de envío: mail., mailing., news.,
 *      newsletter., members., email.…
 *   8. Pie de baja en el cuerpo («unsubscribe», «darte de baja»…), salvo
 *      en respuestas y reenvíos (Re:, Fwd:), que pueden citar un boletín.
 * Si no hay ninguna señal: «persona».
 *
 * Funciones puras: se usan al recibir el correo (webhook), al reclasificar y
 * en las pruebas.
 */

import { GMAIL_VERIFICACION, type Cabeceras } from './direcciones'

export type Categoria = 'persona' | 'servicio'

/** Una regla de la tabla correo_remitentes: «ana@x.com» o un dominio «x.com». */
export type ReglaRemitente = { patron: string; categoria: Categoria }

export type EntradaClasificacion = {
  remitente: string | null | undefined
  cabeceras?: Cabeceras | null
  asunto?: string | null
  texto?: string | null
  html?: string | null
}

export type Clasificacion = { categoria: Categoria; senales: string[] }

export const DOMINIOS_SERVICIO = [
  // Infraestructura y herramientas de la web.
  'vercel.com', 'github.com', 'make.com', 'stripe.com', 'supabase.com', 'supabase.io', 'resend.com',
  'google.com', 'metricool.com', 'linkedin.com', 'anthropic.com', 'windsor.ai', 'codepen.io',
  // Redes sociales y plataformas.
  'instagram.com', 'facebookmail.com', 'netflix.com',
  // SEO y marketing.
  'semrush.com', 'ahrefs.com', 'ubersuggest.com',
]

/** Parte local típica de envíos automáticos (con sufijos como +x, .x, -x, _x). */
export const PATRONES_SERVICIO: RegExp[] = [
  /^(no-?reply|do-?not-?reply|donotreply|noreply)([+._-].*)?$/,
  /^notifications?([+._-].*)?$/,
  /^(mailer-daemon|postmaster|mailer|bounces?)([+._-].*)?$/,
  /^(newsletters?|news|mailing|marketing|digest|updates)([+._-].*)?$/,
  /^(invoices?|billing|receipts?|statements?)([+._-].*)?$/,
]

/** Primer subdominio típico de plataformas de envío («mail.instagram.com»). */
export const SUBDOMINIOS_ENVIO = new Set([
  'mail', 'mailing', 'mailer', 'email', 'emails', 'e', 'em', 'news', 'newsletter', 'newsletters',
  'members', 'marketing', 'notifications', 'notify', 'send', 'bounce', 'mg', 'mkt', 'campaign', 'campaigns',
])

/** Direcciones de la propia web que envían correos del sistema. */
export const REMITENTES_SISTEMA = ['no-reply@obrasdeteatro.com', 'noreply@obrasdeteatro.com', 'boletin@obrasdeteatro.com', 'hola@obrasdeteatro.com']

/** Excepciones que siempre son «persona» (para ver a mano su contenido). */
export const SIEMPRE_PERSONA = [
  // Verificación del reenvío de Gmail: trae el código que hay que copiar.
  GMAIL_VERIFICACION,
]

/**
 * Pie de baja de boletines y notificaciones, en varios idiomas. La misma
 * fuente sirve como expresión de PostgreSQL para reclasificar lo guardado.
 */
export const PIE_DE_BAJA_FUENTE =
  'unsubscribe|darte de baja|darse de baja|darme de baja|dar de baja|cancelar (la |tu |su )?suscripci[oó]n|anular (la |tu |su )?suscripci[oó]n' +
  '|dejar de recibir|no (quieres|deseas) recibir|gestionar (tus |las )?preferencias|preferencias de (correo|email|suscripci[oó]n)' +
  '|manage (your )?(email )?preferences|email preferences|opt[ -]out|desuscrib|desinscri|baixa de la llista|donar-te de baixa|vols deixar de rebre'
export const PIE_DE_BAJA = new RegExp(PIE_DE_BAJA_FUENTE, 'i')

/** Respuesta o reenvío: puede citar un boletín, así que el pie de baja no cuenta. */
export const ES_RESPUESTA = /^\s*(re|fw|fwd|rv|reenv[ií]o|aw|wg)\s*:/i

const SENAL_TEXTO: Record<string, string> = {
  excepcion: 'excepción fija (siempre persona)',
  sistema: 'remitente del propio sistema',
  'auto-submitted': 'cabecera Auto-Submitted',
  precedence: 'cabecera Precedence de envío masivo',
  'list-id': 'cabecera List-Id',
  'list-unsubscribe': 'cabecera List-Unsubscribe',
  'dominio-servicio': 'dominio de un servicio conocido',
  'remitente-automatico': 'dirección de envío automático',
  'subdominio-envio': 'subdominio de envíos',
  'pie-de-baja': 'pie con enlace de baja',
}

/** «list-unsubscribe» → «cabecera List-Unsubscribe»; «regla:x.com» → «marcado a mano: x.com». */
export function explicarSenal(s: string): string {
  return s.startsWith('regla:') ? `marcado a mano: ${s.slice(6)}` : SENAL_TEXTO[s] ?? s
}

const separar = (email: string) => {
  const i = email.lastIndexOf('@')
  return { local: email.slice(0, i), dominio: email.slice(i + 1) }
}

const enDominio = (dominio: string, d: string) => dominio === d || dominio.endsWith(`.${d}`)

/** Normaliza un patrón de regla: dirección exacta o dominio (sin «@» delante). */
export function normalizarPatron(v: string): string | null {
  const p = v.trim().toLowerCase().replace(/^@/, '')
  if (!p || p.length > 320 || /\s/.test(p)) return null
  if (p.includes('@')) return /^[^@]+@[^@]+\.[^@]+$/.test(p) ? p : null
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(p) ? p : null
}

/** El dominio de una dirección («ana@mail.x.com» → «mail.x.com»). */
export const dominioDe = (email: string) => separar(email.trim().toLowerCase()).dominio

/** La regla que aplica: la dirección exacta antes que el dominio más concreto. */
export function reglaQueAplica(email: string, reglas: readonly ReglaRemitente[]): ReglaRemitente | null {
  const exacta = reglas.find(r => r.patron === email)
  if (exacta) return exacta
  const { dominio } = separar(email)
  return reglas
    .filter(r => !r.patron.includes('@') && enDominio(dominio, r.patron))
    .sort((a, b) => b.patron.length - a.patron.length)[0] ?? null
}

function valorCabecera(c: Cabeceras | null | undefined, nombre: string): string | null {
  if (!c) return null
  const entrada = Object.entries(c).find(([k]) => k.toLowerCase() === nombre)
  const v = entrada?.[1]
  const s = Array.isArray(v) ? v.join(', ') : v
  return typeof s === 'string' && s.trim() ? s.trim() : null
}

/** Señales de envío masivo o automático en las cabeceras. */
export function senalesCabeceras(c: Cabeceras | null | undefined): string[] {
  const senales: string[] = []
  const auto = valorCabecera(c, 'auto-submitted')
  if (auto && auto.toLowerCase() !== 'no') senales.push('auto-submitted')
  if (/^(bulk|list|junk)\b/i.test(valorCabecera(c, 'precedence') ?? '')) senales.push('precedence')
  if (valorCabecera(c, 'list-id')) senales.push('list-id')
  if (valorCabecera(c, 'list-unsubscribe')) senales.push('list-unsubscribe')
  return senales
}

export function clasificarCorreo(e: EntradaClasificacion, reglas: readonly ReglaRemitente[] = []): Clasificacion {
  const email = (e.remitente ?? '').trim().toLowerCase()
  if (!email.includes('@')) return { categoria: 'persona', senales: [] }
  if (SIEMPRE_PERSONA.includes(email)) return { categoria: 'persona', senales: ['excepcion'] }

  const regla = reglaQueAplica(email, reglas)
  if (regla) return { categoria: regla.categoria, senales: [`regla:${regla.patron}`] }

  if (REMITENTES_SISTEMA.includes(email)) return { categoria: 'servicio', senales: ['sistema'] }

  const deCabeceras = senalesCabeceras(e.cabeceras)
  if (deCabeceras.length) return { categoria: 'servicio', senales: deCabeceras }

  const { local, dominio } = separar(email)
  if (DOMINIOS_SERVICIO.some(d => enDominio(dominio, d))) return { categoria: 'servicio', senales: ['dominio-servicio'] }
  if (PATRONES_SERVICIO.some(p => p.test(local))) return { categoria: 'servicio', senales: ['remitente-automatico'] }
  const etiquetas = dominio.split('.')
  if (etiquetas.length >= 3 && SUBDOMINIOS_ENVIO.has(etiquetas[0])) return { categoria: 'servicio', senales: ['subdominio-envio'] }

  if (!ES_RESPUESTA.test(e.asunto ?? '') && PIE_DE_BAJA.test(`${e.texto ?? ''}\n${e.html ?? ''}`)) {
    return { categoria: 'servicio', senales: ['pie-de-baja'] }
  }
  return { categoria: 'persona', senales: [] }
}

/** Solo por la dirección del remitente (compatibilidad). */
export function clasificar(remitente: string | null | undefined): Categoria {
  return clasificarCorreo({ remitente }).categoria
}
