import { analiticaConsentida } from './analitica'

/**
 * Eventos propios de Google Analytics 4. Solo se envían si la persona aceptó
 * las cookies analíticas: sin consentimiento, components/Analitica.tsx no
 * carga gtag y aquí no se hace nada (ni se encola para después).
 *
 * Parámetros, todos de texto para poder usarlos como dimensiones en GA4:
 *   - espacio: slug de la ficha;
 *   - origen: desde dónde se pulsó o se abrió;
 *   - sesion: 'si' | 'no'.
 */
export type EventoAnalitica = 'claim_click' | 'claim_form_open' | 'claim_submit' | 'correction_submit'

type VentanaGA = { gtag?: (...args: unknown[]) => void }

export function medirEvento(nombre: EventoAnalitica, parametros: Record<string, string>): boolean {
  if (typeof window === 'undefined') return false
  let consentida = false
  try {
    consentida = analiticaConsentida(
      window.localStorage.getItem('cookiePreferences'),
      window.localStorage.getItem('cookieConsentDate'),
    )
  } catch {
    return false
  }
  const gtag = (window as unknown as VentanaGA).gtag
  if (!consentida || typeof gtag !== 'function') return false
  gtag('event', nombre, parametros)
  return true
}

export const siNo = (v: boolean) => (v ? 'si' : 'no')
