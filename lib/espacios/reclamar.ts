import { withNext } from '@/lib/auth/next-param'
import { ANCLA_RECLAMAR } from './espacios'

/**
 * Rutas del recorrido «Reclama la ficha». Funciones puras.
 *
 * La vuelta tras registrarse o iniciar sesión es /espacios/<slug>#reclamar:
 * la ficha se abre con el formulario de reclamación desplegado.
 */
export const rutaReclamar = (slug: string) => `/espacios/${slug}#${ANCLA_RECLAMAR}`

/** Sin sesión, el botón lleva al registro (la mayoría no tiene cuenta); el login queda como segunda opción. */
export const registroParaReclamar = (slug: string) => withNext('/auth/registro', rutaReclamar(slug))
export const loginParaReclamar = (slug: string) => withNext('/auth/login', rutaReclamar(slug))

const VUELTA_RECLAMAR = new RegExp(`^/espacios/([a-z0-9]+(?:-[a-z0-9]+)*)#${ANCLA_RECLAMAR}$`)

/** Si `next` es la vuelta a reclamar una ficha, su slug; si no, null. */
export function slugDeReclamar(next: string | null | undefined): string | null {
  return (next && VUELTA_RECLAMAR.exec(next)?.[1]) || null
}
