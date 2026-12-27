/**
 * Comprueba, antes de llamar a Make, que la imagen o el vídeo se pueden
 * descargar y cumplen lo que exige la red. Así un fallo evitable no deja la
 * publicación en «error» ni gasta una ejecución.
 */
import type { Formato, Red } from './publicaciones'

const MB = 1024 * 1024
const TIEMPO_MS = 8_000

type Cabeceras = { tipo: string; tamano: number | null } | { error: string }

async function cabeceras(url: string, fetcher: typeof fetch): Promise<Cabeceras> {
  for (const metodo of ['HEAD', 'GET'] as const) {
    try {
      const r = await fetcher(url, {
        method: metodo, redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(TIEMPO_MS),
        headers: metodo === 'GET' ? { Range: 'bytes=0-0' } : undefined,
      })
      if (metodo === 'GET') void r.body?.cancel().catch(() => {})
      if (!r.ok && r.status !== 206) {
        if (metodo === 'HEAD' && (r.status === 405 || r.status === 403)) continue
        return { error: `La dirección respondió ${r.status}: no se puede descargar.` }
      }
      const tipo = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
      const rango = r.headers.get('content-range')?.match(/\/(\d+)$/)?.[1]
      const largo = metodo === 'GET' ? rango : r.headers.get('content-length')
      return { tipo, tamano: largo ? Number(largo) : null }
    } catch (e) {
      if (metodo === 'HEAD') continue
      return { error: `No se pudo comprobar el archivo (${e instanceof Error && e.name === 'TimeoutError' ? 'tardó demasiado' : 'sin respuesta'}).` }
    }
  }
  return { error: 'No se pudo comprobar el archivo.' }
}

/** null si el medio vale; si no, el motivo. */
export async function comprobarMedio(red: Red, formato: Formato, url: string | null, fetcher: typeof fetch = fetch): Promise<string | null> {
  if (formato === 'texto' || !url) return null
  const c = await cabeceras(url, fetcher)
  if ('error' in c) return c.error
  if (formato === 'imagen') {
    if (!c.tipo.startsWith('image/')) return `La dirección de la imagen no es una imagen (${c.tipo || 'tipo desconocido'}).`
    if (red === 'instagram' && c.tipo !== 'image/jpeg') return `Instagram solo acepta imágenes JPEG y esta es ${c.tipo}. Súbela en .jpg.`
    if (c.tamano !== null && c.tamano > 8 * MB) return 'La imagen pesa más de 8 MB, el máximo de Instagram y Facebook.'
  }
  if (formato === 'reel') {
    if (!['video/mp4', 'video/quicktime'].includes(c.tipo)) return `El reel tiene que ser un vídeo MP4 o MOV (es ${c.tipo || 'tipo desconocido'}).`
    if (c.tamano !== null && c.tamano > 1024 * MB) return 'El vídeo pesa más de 1 GB.'
  }
  return null
}
