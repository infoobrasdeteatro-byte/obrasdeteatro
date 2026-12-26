import { useSyncExternalStore } from 'react'

/** Hay versión nueva solo si se conocen las dos y son distintas (en local no hay versión). */
export function esVersionNueva(abierta: string | null | undefined, publicada: string | null | undefined): boolean {
  return !!abierta && !!publicada && abierta !== publicada
}

const CADA_MS = 60_000
let nueva = false
let vigilando = false
const oyentes = new Set<() => void>()

function marcar() {
  if (nueva) return
  nueva = true
  oyentes.forEach(f => f())
}

async function comprobar(abierta: string) {
  try {
    const r = await fetch(`/api/version?t=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return
    const { version } = (await r.json()) as { version: string | null }
    if (esVersionNueva(abierta, version)) marcar()
  } catch { /* sin conexión: se vuelve a intentar */ }
}

/** Empieza a vigilar (una sola vez por pestaña): cada minuto y al volver a la pestaña. */
export function vigilarVersion(abierta: string | null): () => void {
  if (!abierta || vigilando || typeof window === 'undefined') return () => {}
  vigilando = true
  const revisar = () => { if (document.visibilityState === 'visible') void comprobar(abierta) }
  const intervalo = window.setInterval(revisar, CADA_MS)
  document.addEventListener('visibilitychange', revisar)
  window.addEventListener('focus', revisar)
  revisar()
  return () => {
    vigilando = false
    window.clearInterval(intervalo)
    document.removeEventListener('visibilitychange', revisar)
    window.removeEventListener('focus', revisar)
  }
}

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f) } }

/** true cuando esta pantalla es de una versión anterior del panel. */
export function useVersionNueva(): boolean {
  return useSyncExternalStore(suscribir, () => nueva, () => false)
}
