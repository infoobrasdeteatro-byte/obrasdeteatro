/**
 * Redes sociales de ObrasDeTeatro® (Instagram, Facebook, Threads, WhatsApp, X):
 * reglas comunes al panel, al agente y a la publicación. Sin dependencias de
 * servidor: también lo usa la pantalla para la vista previa.
 */

export const REDES = ['instagram', 'facebook', 'threads', 'whatsapp', 'x'] as const
export type Red = (typeof REDES)[number]
export const FORMATOS = ['imagen', 'reel', 'texto'] as const
export type Formato = (typeof FORMATOS)[number]
export const ESTADOS = ['pendiente', 'aprobada', 'publicando', 'publicada', 'descartada', 'error'] as const
export type Estado = (typeof ESTADOS)[number]

/** Las que publica Make al aprobar. Las demás, a mano. */
export const AUTOMATICAS: ReadonlySet<Red> = new Set(['instagram', 'facebook'])
export const esAutomatica = (r: string): boolean => AUTOMATICAS.has(r as Red)

export const NOMBRE_RED: Record<Red, string> = { instagram: 'Instagram', facebook: 'Facebook', threads: 'Threads', whatsapp: 'WhatsApp', x: 'X' }
export const NOMBRE_FORMATO: Record<Formato, string> = { imagen: 'Publicación con imagen', reel: 'Reel', texto: 'Solo texto' }
export const FORMATOS_DE: Record<Red, readonly Formato[]> = {
  instagram: ['imagen', 'reel'], facebook: ['imagen', 'reel'], threads: ['texto', 'imagen'], whatsapp: ['texto', 'imagen'], x: ['texto', 'imagen'],
}
/** Límites de cada red para el texto. */
export const MAX_TEXTO: Record<Red, number> = { instagram: 2200, facebook: 5000, threads: 500, whatsapp: 2000, x: 280 }
export const MAX_TITULO = 200
export const MAX_ALT = 300

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  pendiente: 'Por revisar', aprobada: 'Lista para publicar a mano', publicando: 'Publicando…',
  publicada: 'Publicada', descartada: 'Descartada', error: 'Error',
}

/** Instagram acepta imágenes entre 4:5 (vertical) y 1,91:1 (horizontal). */
export const PROPORCION_MIN_IG = 4 / 5
export const PROPORCION_MAX_IG = 1.91
const TOLERANCIA = 0.01

export function proporcionInstagramValida(ancho: number, alto: number): boolean {
  if (!(ancho > 0 && alto > 0)) return false
  const r = ancho / alto
  return r >= PROPORCION_MIN_IG - TOLERANCIA && r <= PROPORCION_MAX_IG + TOLERANCIA
}

export const esUrlHttps = (v: unknown): boolean => {
  if (typeof v !== 'string' || /\s/.test(v.trim())) return false
  try { return new URL(v.trim()).protocol === 'https:' } catch { return false }
}

export type Borrador = {
  red: string; formato: string; titulo: string; texto: string
  imagen_url?: string | null; video_url?: string | null; texto_alternativo?: string | null; enlace_url?: string | null
}

const contar = (texto: string, re: RegExp) => (texto.match(re) ?? []).length

/** Comprueba un borrador. Devuelve el motivo del rechazo o null. */
export function validarBorrador(b: Borrador): string | null {
  if (!(REDES as readonly string[]).includes(b.red)) return 'La red tiene que ser Instagram, Facebook, Threads, WhatsApp o X.'
  const red = b.red as Red
  if (!FORMATOS_DE[red].includes(b.formato as Formato)) return `En ${NOMBRE_RED[red]} el formato tiene que ser: ${FORMATOS_DE[red].map(f => NOMBRE_FORMATO[f].toLowerCase()).join(' o ')}.`
  const titulo = (b.titulo ?? '').trim()
  if (!titulo || titulo.length > MAX_TITULO) return `El título interno es obligatorio (máximo ${MAX_TITULO} caracteres).`
  const texto = (b.texto ?? '').trim()
  if (!texto) return 'El texto es obligatorio.'
  if (texto.length > MAX_TEXTO[red]) return `En ${NOMBRE_RED[red]} el texto no puede pasar de ${MAX_TEXTO[red]} caracteres (tiene ${texto.length}).`
  if (red === 'instagram') {
    if (contar(texto, /#[\p{L}\p{N}_]+/gu) > 30) return 'Instagram admite como máximo 30 hashtags.'
    if (contar(texto, /(^|\s)@[\w.]+/g) > 20) return 'Instagram admite como máximo 20 menciones (@).'
  }
  for (const [campo, valor] of [['imagen_url', b.imagen_url], ['video_url', b.video_url], ['enlace_url', b.enlace_url]] as const) {
    if (valor && !esUrlHttps(valor)) return `«${campo}» tiene que ser una dirección https.`
  }
  if (b.formato === 'imagen' && !b.imagen_url) return 'Falta la imagen (dirección https).'
  if (b.formato === 'reel' && !b.video_url) return 'Falta el vídeo del reel (dirección https a un .mp4).'
  if ((b.texto_alternativo ?? '').length > MAX_ALT) return `El texto alternativo no puede pasar de ${MAX_ALT} caracteres.`
  return null
}

/** Fila lista para guardar (vacíos a null y sin medios que el formato no usa). */
export function filaBorrador(b: Borrador): Record<string, string | null> {
  const t = (v: string | null | undefined) => (v ?? '').trim() || null
  return {
    red: b.red, formato: b.formato, titulo: b.titulo.trim(), texto: b.texto.trim(),
    imagen_url: b.formato === 'imagen' ? t(b.imagen_url) : null,
    video_url: b.formato === 'reel' ? t(b.video_url) : null,
    texto_alternativo: b.formato === 'imagen' ? t(b.texto_alternativo) : null,
    enlace_url: t(b.enlace_url),
  }
}

export const PREFIJO_SIN_CONFIRMAR = 'Sin confirmar: '
export const esSinConfirmar = (error: string | null | undefined) => !!error?.startsWith(PREFIJO_SIN_CONFIRMAR)

export function urlIntentPost(red: 'threads' | 'x', texto: string): string {
  const base = red === 'threads'
    ? 'https://www.threads.net/intent/post'
    : 'https://x.com/intent/post'
  return `${base}?text=${encodeURIComponent(texto)}`
}

export function formatearFechaMadrid(fecha: string): string {
  const partes = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(fecha))
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => partes.find(p => p.type === tipo)?.value ?? ''
  return `${parte('day')}/${parte('month')}/${parte('year')} ${parte('hour')}:${parte('minute')}`
}

/** Enlace final que devuelve el escenario de Make (salida «enlace»). */
export function enlaceDeSalidas(salidas: unknown): string | null {
  if (!salidas || typeof salidas !== 'object') return null
  const v = (salidas as Record<string, unknown>).enlace
  return typeof v === 'string' && esUrlHttps(v) ? v.trim() : null
}

/** Enlace pegado a mano: tiene que ser de la red correspondiente. */
export function esEnlaceDeLaRed(red: Red, url: string): boolean {
  if (!esUrlHttps(url)) return false
  const host = new URL(url.trim()).hostname.replace(/^www\./, '')
  const dominios: Record<Red, string[]> = {
    instagram: ['instagram.com'], facebook: ['facebook.com', 'fb.com', 'fb.watch'],
    threads: ['threads.net', 'threads.com'], whatsapp: ['whatsapp.com'], x: ['x.com', 'twitter.com'],
  }
  return dominios[red].some(d => host === d || host.endsWith(`.${d}`))
}

export type Publicacion = {
  id: string; red: Red; formato: Formato; titulo: string; texto: string
  imagen_url: string | null; video_url: string | null; texto_alternativo: string | null; enlace_url: string | null
  origen: 'panel' | 'agente'; estado: Estado; aprobada_at: string | null; publicada_at: string | null
  publicacion_url: string | null; error: string | null; created_at: string
}

export const COLUMNAS = 'id, red, formato, titulo, texto, imagen_url, video_url, texto_alternativo, enlace_url, origen, estado, aprobada_at, publicada_at, publicacion_url, error, created_at'

/** Estados en los que el borrador se puede editar y aprobar. */
export const REVISABLES: ReadonlySet<Estado> = new Set(['pendiente', 'error'])
