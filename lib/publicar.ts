import { withNext } from '@/lib/auth/next-param'

/**
 * «Publica tu convocatoria» y «Publica tu casting»: a dónde llevan y qué se
 * enseña en el registro y el login cuando se llega desde ahí (igual que
 * «Reclama la ficha», lib/espacios/reclamar.ts). Funciones puras.
 */
export const DESTINOS_PUBLICAR = {
  '/convocatoria/nueva': {
    boton: 'Publica tu convocatoria',
    titulo: 'Publica tu convocatoria gratis',
    registro: 'Crea tu cuenta gratis y publica hasta 3 convocatorias al mes. La Redacción las revisa antes de publicarlas.',
    login: 'Inicia sesión para publicarla: hasta 3 convocatorias al mes gratis, revisadas por la Redacción.',
  },
  '/castings/nuevo': {
    boton: 'Publica tu casting',
    titulo: 'Publica tu casting gratis',
    registro: 'Crea tu cuenta gratis y publica 1 casting al mes. La Redacción lo revisa antes de publicarlo.',
    login: 'Inicia sesión para publicarlo: 1 casting al mes gratis, revisado por la Redacción.',
  },
} as const

export type DestinoPublicar = keyof typeof DESTINOS_PUBLICAR

export const esDestinoPublicar = (next: string | null | undefined): next is DestinoPublicar =>
  typeof next === 'string' && Object.prototype.hasOwnProperty.call(DESTINOS_PUBLICAR, next)

export const registroParaPublicar = (destino: DestinoPublicar) => withNext('/auth/registro', destino)
export const loginParaPublicar = (destino: DestinoPublicar) => withNext('/auth/login', destino)
