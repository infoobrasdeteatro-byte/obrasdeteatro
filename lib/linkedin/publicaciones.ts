/**
 * Publicaciones de la página de LinkedIn: lo que no toca la red ni la base.
 *
 * Fechas en hora canaria, plantillas de texto por tipo de contenido, elección
 * de temas del lote semanal, lectura de la imagen Open Graph y validación de
 * lo que edita administración. La lectura del contenido, el envío de correos y
 * la llamada a Make viven en preparar.ts y publicar.ts.
 *
 * Los textos se redactan con plantillas, sin IA: la web no llama a modelos de
 * lenguaje fuera de la pasarela de ScenaIA. Administración los revisa y edita
 * antes de aprobarlos.
 */

import { getCountryByCode } from '@/lib/geo/countries'

export const SITIO = 'https://www.obrasdeteatro.com'
/** Imagen de la web cuando la página enlazada no tiene una propia. */
export const IMAGEN_POR_DEFECTO = `${SITIO}/opengraph-image.png`
export const ZONA = 'Atlantic/Canary'
/** Escenario «LinkedIn · Publicar en la página ObrasDeTeatro®» (Make, equipo 3029327). */
export const ESCENARIO_LINKEDIN_POR_DEFECTO = 8098311
/** Hora aproximada a la que sale el cron de publicación (vercel.json: 09:30 UTC). */
export const HORA_PUBLICACION = '9:30'
export const POR_LOTE = 2
/** Un tema no se repite si ya salió en un lote de las últimas 12 semanas. */
export const SEMANAS_SIN_REPETIR = 12
export const MAX_TEXTO = 3000
export const MAX_ALT = 300

export const TIPOS = ['convocatoria', 'espacio', 'noticias', 'ciudad', 'cartelera'] as const
export type Tipo = (typeof TIPOS)[number]

export const ESTADOS = ['pendiente', 'aprobada', 'publicando', 'publicada', 'descartada', 'error'] as const
export type Estado = (typeof ESTADOS)[number]

export const ETIQUETA_TIPO: Record<Tipo, string> = {
  convocatoria: 'Convocatoria',
  espacio: 'Espacio escénico',
  noticias: 'Noticias de la semana',
  ciudad: 'Ciudad del directorio',
  cartelera: 'Cartelera',
}

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  pendiente: 'Pendiente de revisión',
  aprobada: 'Aprobada',
  publicando: 'Publicándose',
  publicada: 'Publicada',
  descartada: 'Descartada',
  error: 'Error al publicar',
}

export type Publicacion = {
  id: string
  lote: string
  tipo: Tipo
  tema: string
  titulo: string
  texto: string
  imagen_url: string | null
  texto_alternativo: string | null
  enlace_url: string
  estado: Estado
  fecha_prevista: string
  aprobada_at: string | null
  publicada_at: string | null
  publicacion_url: string | null
  error: string | null
  intentos: number
  created_at: string
}

/** Lo que se inserta como borrador (la imagen se añade después, al leer la página). */
export type Borrador = {
  tipo: Tipo
  tema: string
  titulo: string
  texto: string
  enlace_url: string
  texto_alternativo: string | null
}

// ── Fechas (hora canaria) ───────────────────────────────────────────────────

const DIA_MS = 86_400_000

/** «2026-12-07»: el día en Canarias. */
export function fechaCanaria(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

/** 1 = lunes … 7 = domingo, en Canarias. */
export function diaSemanaCanaria(d: Date): number {
  const corto = new Intl.DateTimeFormat('en-US', { timeZone: ZONA, weekday: 'short' }).format(d)
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(corto) + 1
}

/** Suma días a una fecha «AAAA-MM-DD» (sin horas: no le afecta el horario de verano). */
export function sumarDias(fecha: string, dias: number): string {
  return new Date(Date.parse(`${fecha}T12:00:00Z`) + dias * DIA_MS).toISOString().slice(0, 10)
}

/** El lunes de la semana (Canarias): la clave del lote. */
export function loteDe(ahora: Date): string {
  return sumarDias(fechaCanaria(ahora), 1 - diaSemanaCanaria(ahora))
}

/** Semana del año (aproximada) para rotar los tipos de contenido. */
export function numeroSemana(lote: string): number {
  return Math.floor(Date.parse(`${lote}T12:00:00Z`) / (7 * DIA_MS))
}

/**
 * Fechas por defecto del lote: el próximo martes y el próximo jueves, siempre
 * después de hoy. Un lunes: martes y jueves de esa semana.
 */
export function fechasPorDefecto(ahora: Date): [string, string] {
  const hoy = fechaCanaria(ahora)
  const dia = diaSemanaCanaria(ahora)
  const proximo = (objetivo: number) => sumarDias(hoy, ((objetivo - dia + 7) % 7) || 7)
  const martes = proximo(2)
  const jueves = proximo(4)
  return martes < jueves ? [martes, jueves] : [jueves, martes]
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** «AAAA-MM-DD» o ISO → «15 de diciembre de 2026» (en Canarias si trae hora). */
export function fechaLarga(valor: string): string {
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : fechaCanaria(new Date(valor))
  const [a, m, d] = dia.split('-').map(Number)
  return `${d} de ${MESES[m - 1]} de ${a}`
}

/** «martes 8 de diciembre». */
export function fechaCorta(fecha: string): string {
  const dias = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
  const d = new Date(`${fecha}T12:00:00Z`)
  const semana = dias[(d.getUTCDay() + 6) % 7]
  return `${semana} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
}

// ── Texto ───────────────────────────────────────────────────────────────────

/** Recorta en la última frase completa que quepa; si no hay, en la última palabra, con «…». */
export function recortar(texto: string | null | undefined, max: number): string {
  const t = (texto ?? '').replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const corte = t.slice(0, max)
  const frase = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('! '), corte.lastIndexOf('? '))
  if (frase > max * 0.3) return corte.slice(0, frase + 1)
  const palabra = corte.lastIndexOf(' ')
  return `${(palabra > 0 ? corte.slice(0, palabra) : corte).replace(/[\s,;:.]+$/, '')}…`
}

/** «Santa Cruz de Tenerife» → «#SantaCruzDeTenerife». */
export function hashtag(texto: string): string {
  const palabras = texto.normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean)
  return `#${palabras.map(p => p[0].toUpperCase() + p.slice(1)).join('')}`
}

const pais = (code: string | null | undefined) => (code ? getCountryByCode(code)?.name ?? null : null)

const lugar = (ciudad: string | null | undefined, paisCode: string | null | undefined) =>
  [ciudad?.trim() || null, pais(paisCode)].filter(Boolean).join(', ')

const HASHTAG_CATEGORIA: Record<string, string> = {
  premio: '#Premios',
  beca: '#Becas',
  residencia: '#ResidenciasArtísticas',
  festival: '#Festivales',
  casting: '#Casting',
  ayuda: '#Ayudas',
}

const bloques = (...partes: (string | null | false | undefined)[]) => partes.filter(Boolean).join('\n\n')

// ── Plantillas por tipo ─────────────────────────────────────────────────────

export type ConvocatoriaDatos = {
  id: string
  title: string
  description: string | null
  category: string | null
  deadline: string | null
  prize: string | null
  entidad_convocante: string | null
  pais_code: string | null
  ciudad: string | null
}

export function borradorConvocatoria(c: ConvocatoriaDatos): Borrador {
  const enlace = `${SITIO}/convocatoria/${encodeURIComponent(c.id)}`
  const donde = lugar(c.ciudad, c.pais_code)
  const quien = c.entidad_convocante?.trim()
  const apertura = quien
    ? `${quien} abre la convocatoria «${c.title.trim()}»${donde ? ` (${donde})` : ''}.`
    : `Abierta la convocatoria «${c.title.trim()}»${donde ? ` (${donde})` : ''}.`
  const datos = [
    c.prize?.trim() ? `Dotación: ${recortar(c.prize, 160)}` : null,
    c.deadline ? `Plazo: hasta el ${fechaLarga(c.deadline)}.` : null,
  ].filter(Boolean).join('\n')
  const etiquetas = ['#ArtesEscénicas', '#Teatro', '#Convocatorias', HASHTAG_CATEGORIA[c.category ?? '']].filter(Boolean)
  return {
    tipo: 'convocatoria',
    tema: `convocatoria:${c.id}`,
    titulo: recortar(c.title, 200),
    texto: bloques(
      apertura,
      recortar(c.description, 420),
      datos,
      `Las bases, los requisitos y el enlace para inscribirse, en ObrasDeTeatro:\n${enlace}`,
      [...new Set(etiquetas)].join(' '),
    ),
    enlace_url: enlace,
    texto_alternativo: recortar(`Convocatoria «${c.title.trim()}» en ObrasDeTeatro`, MAX_ALT),
  }
}

export type NoticiasDatos = { lote: string; titulares: { titular: string; fuente: string | null }[] }

export function borradorNoticias(n: NoticiasDatos): Borrador {
  const enlace = `${SITIO}/noticias`
  const lista = n.titulares.slice(0, 4).map(t => `· ${recortar(t.titular, 140)}${t.fuente ? ` (${t.fuente})` : ''}`).join('\n')
  return {
    tipo: 'noticias',
    tema: `noticias:${n.lote}`,
    titulo: `Noticias de la semana del ${fechaLarga(n.lote)}`,
    texto: bloques(
      'La semana en las artes escénicas, en algunos titulares:',
      lista,
      `Cada día reunimos la actualidad del teatro, la danza y el circo en español, con enlace a cada medio:\n${enlace}`,
      '#ArtesEscénicas #Teatro #Danza #Cultura',
    ),
    enlace_url: enlace,
    texto_alternativo: 'Noticias de artes escénicas en ObrasDeTeatro',
  }
}

export type EspacioDatos = {
  slug: string
  nombre: string
  municipio: string | null
  pais_code: string | null
  aforo: number | null
  descripcion: string | null
}

export function borradorEspacio(e: EspacioDatos): Borrador {
  const enlace = `${SITIO}/espacios/${encodeURIComponent(e.slug)}`
  const donde = lugar(e.municipio, e.pais_code)
  const etiquetas = ['#EspaciosEscénicos', '#Teatro', '#ArtesEscénicas', e.municipio ? hashtag(e.municipio) : null].filter(Boolean)
  return {
    tipo: 'espacio',
    tema: `espacio:${e.slug}`,
    titulo: e.nombre,
    texto: bloques(
      `${e.nombre.trim()}${donde ? `, en ${donde}` : ''}.`,
      recortar(e.descripcion, 460),
      e.aforo && e.aforo > 0 ? `Aforo: ${e.aforo.toLocaleString('es-ES')} localidades.` : null,
      `Su ficha, con ubicación, accesibilidad y datos de contacto, forma parte del directorio de espacios escénicos de ObrasDeTeatro:\n${enlace}`,
      etiquetas.join(' '),
    ),
    enlace_url: enlace,
    texto_alternativo: recortar(`${e.nombre.trim()}${donde ? `, ${donde}` : ''}`, MAX_ALT),
  }
}

export type CiudadDatos = { pais_code: string; municipio: string; municipio_slug: string; total: number; ejemplos: string[] }

export function borradorCiudad(c: CiudadDatos): Borrador {
  const enlace = `${SITIO}/espacios/${c.pais_code.toLowerCase()}/${encodeURIComponent(c.municipio_slug)}`
  const donde = lugar(c.municipio, c.pais_code)
  const ejemplos = c.ejemplos.slice(0, 3)
  return {
    tipo: 'ciudad',
    tema: `ciudad:${c.pais_code.toLowerCase()}/${c.municipio_slug}`,
    titulo: `Espacios escénicos de ${c.municipio}`,
    texto: bloques(
      `${donde}: ${c.total} ${c.total === 1 ? 'espacio escénico' : 'espacios escénicos'} en nuestro directorio${ejemplos.length ? `, entre ellos ${ejemplos.join(', ')}` : ''}.`,
      'Teatros, auditorios, salas y centros culturales con su ubicación en el mapa, aforo, accesibilidad y contacto, reunidos en una sola página:',
      enlace,
      '¿Falta algún espacio? Desde la propia página se puede proponer.',
      ['#EspaciosEscénicos', '#Teatro', hashtag(c.municipio)].join(' '),
    ),
    enlace_url: enlace,
    texto_alternativo: `Espacios escénicos de ${donde} en ObrasDeTeatro`,
  }
}

export type CarteleraDatos = {
  slug: string
  titulo: string
  compania_nombre: string | null
  sinopsis: string | null
  proxima: { inicio: string; ciudad: string | null; lugar_nombre: string | null; pais_code: string | null } | null
}

export function borradorCartelera(e: CarteleraDatos): Borrador {
  const enlace = `${SITIO}/cartelera/${encodeURIComponent(e.slug)}`
  const p = e.proxima
  const cuando = p ? `Próxima función: ${fechaLarga(p.inicio)}${p.lugar_nombre ? `, en ${p.lugar_nombre}` : ''}${p.ciudad ? ` (${lugar(p.ciudad, p.pais_code)})` : ''}.` : null
  return {
    tipo: 'cartelera',
    tema: `cartelera:${e.slug}`,
    titulo: e.titulo,
    texto: bloques(
      `«${e.titulo.trim()}»${e.compania_nombre?.trim() ? `, de ${e.compania_nombre.trim()}` : ''}.`,
      recortar(e.sinopsis, 420),
      cuando,
      `Fechas, horarios y entradas en la cartelera de ObrasDeTeatro:\n${enlace}`,
      '#Teatro #Cartelera #ArtesEscénicas',
    ),
    enlace_url: enlace,
    texto_alternativo: recortar(`Cartel de «${e.titulo.trim()}»`, MAX_ALT),
  }
}

// ── Elección del lote ───────────────────────────────────────────────────────

/**
 * Tipos del lote: uno de cada tipo, rotando cada semana el orden de
 * preferencia y evitando, si se puede, los tipos del lote anterior.
 * `disponibles`: los tipos para los que hay un borrador posible.
 */
export function elegirTipos(disponibles: ReadonlySet<Tipo>, anteriores: ReadonlySet<Tipo>, lote: string, cuantos = POR_LOTE): Tipo[] {
  const k = numeroSemana(lote) % TIPOS.length
  const orden = [...TIPOS.slice(k), ...TIPOS.slice(0, k)].filter(t => disponibles.has(t))
  const nuevos = orden.filter(t => !anteriores.has(t))
  const repetidos = orden.filter(t => anteriores.has(t))
  return [...nuevos, ...repetidos].slice(0, cuantos)
}

// ── Imagen Open Graph ───────────────────────────────────────────────────────

/** La imagen og:image de un HTML, como URL https absoluta, o null. */
export function extraerOgImage(html: string, base: string): string | null {
  for (const etiqueta of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const nombre = /\b(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(etiqueta)?.[1]?.toLowerCase()
    if (nombre !== 'og:image' && nombre !== 'og:image:url' && nombre !== 'og:image:secure_url') continue
    const contenido = /\bcontent\s*=\s*["']([^"']+)["']/i.exec(etiqueta)?.[1]
    if (!contenido) continue
    try {
      const url = new URL(contenido.replace(/&amp;/g, '&'), base)
      if (url.protocol === 'http:') url.protocol = 'https:'
      if (url.protocol === 'https:') return url.toString()
    } catch { /* URL no válida: se prueba la siguiente */ }
  }
  return null
}

// ── Edición desde el panel ──────────────────────────────────────────────────

export type Edicion = { texto: string; imagen_url: string; texto_alternativo: string; fecha_prevista: string }

export function esUrlHttps(v: string): boolean {
  if (!/^https:\/\/[^\s]+$/i.test(v)) return false
  try { return new URL(v).protocol === 'https:' } catch { return false }
}

/** null si se puede guardar; si no, el motivo. `hoy`: fecha canaria. */
export function validarEdicion(e: Edicion, hoy: string): string | null {
  const texto = e.texto.trim()
  if (!texto) return 'El texto no puede quedar vacío.'
  if (texto.length > MAX_TEXTO) return `El texto pasa de ${MAX_TEXTO} caracteres (LinkedIn admite 3.000).`
  if (e.imagen_url.trim() && !esUrlHttps(e.imagen_url.trim())) return 'La imagen tiene que ser una dirección https.'
  if (e.texto_alternativo.trim().length > MAX_ALT) return `El texto alternativo pasa de ${MAX_ALT} caracteres.`
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.fecha_prevista) || Number.isNaN(Date.parse(`${e.fecha_prevista}T12:00:00Z`))) return 'La fecha no es válida.'
  if (e.fecha_prevista < hoy) return 'La fecha ya ha pasado.'
  return null
}

/**
 * Prefijo del error cuando no se sabe si Make publicó (sin respuesta, sin
 * confirmación). Volver a aprobar esa publicación puede duplicarla.
 */
export const PREFIJO_SIN_CONFIRMAR = 'Sin confirmar: '

export const esSinConfirmar = (error: string | null | undefined) => !!error?.startsWith(PREFIJO_SIN_CONFIRMAR)

/** Enlace a una publicación de LinkedIn que se puede guardar a mano. */
export function esEnlaceLinkedin(v: string): boolean {
  if (!esUrlHttps(v)) return false
  try { return /(^|\.)linkedin\.com$/.test(new URL(v).hostname) } catch { return false }
}

/** Estados desde los que administración puede editar, aprobar o descartar. */
export const EDITABLES: ReadonlySet<Estado> = new Set(['pendiente', 'aprobada', 'descartada', 'error'])

// ── Respuesta de Make ───────────────────────────────────────────────────────

/** Enlace a la publicación a partir de las salidas del escenario (urn o url), o null. */
export function enlacePublicacion(salidas: unknown): string | null {
  if (!salidas || typeof salidas !== 'object') return null
  const o = salidas as Record<string, unknown>
  const url = typeof o.url === 'string' ? o.url.trim() : ''
  if (url && esUrlHttps(url)) return url
  const urn = typeof o.urn === 'string' ? o.urn.trim() : typeof o.id === 'string' ? o.id.trim() : ''
  return /^urn:li:(share|ugcPost|activity):[\w-]+$/.test(urn) ? `https://www.linkedin.com/feed/update/${urn}/` : null
}
