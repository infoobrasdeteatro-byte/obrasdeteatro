/**
 * Candidatos de captación (tabla agente_candidatos) vistos desde /admin/candidatos.
 * Funciones puras: filtros, paginación, extracto y validación de la edición.
 * La validación reutiliza los campos de actualizar_candidato (lib/agente/directas.ts);
 * la diferencia es que aquí administración SÍ puede poner «aprobado».
 */

import { esFechaValida } from '@/lib/convocatorias/importacion'
import { CANDIDATO } from '@/lib/agente/directas'
import { ESTADOS, ORIGEN_BLOQUE, PROGRAMAS, type Estado } from './catalogo'
import { uno, validarCampos } from '@/lib/agente/campos'

export { ESTADOS, ORIGEN_BLOQUE, PROGRAMAS }
export type { Estado }
export const POR_PAGINA = 50
export const MAX_SELECCION = 50
export const MAX_BUSQUEDA = 80

export type Filtros = { programa: string; estado: string; q: string; pagina: number }

type Params = Record<string, string | string[] | undefined>
const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''

/** Lee y sanea los parámetros de la URL: lo que no es del catálogo se ignora. */
export function leerFiltros(p: Params): Filtros {
  const programa = primero(p.programa)
  const estado = primero(p.estado)
  const pagina = Math.floor(Number(primero(p.pagina)))
  return {
    programa: (PROGRAMAS as readonly string[]).includes(programa) ? programa : '',
    estado: (ESTADOS as readonly string[]).includes(estado) ? estado : '',
    q: primero(p.q).trim().slice(0, MAX_BUSQUEDA),
    pagina: Number.isFinite(pagina) && pagina >= 1 ? Math.min(pagina, 10000) : 1,
  }
}

/** El texto de búsqueda sin los caracteres que tienen sentido en un filtro `or()` de PostgREST. */
export const limpiarBusqueda = (q: string) => q.replace(/[,()*%\\"']/g, ' ').replace(/\s+/g, ' ').trim()

/** Lo mínimo que se usa de una consulta de supabase-js (tipada a mano: la real es demasiado profunda para TS). */
export type Consulta = PromiseLike<{ data: unknown[] | null; count: number | null; error: { message: string } | null }> & {
  eq: (c: string, v: string) => Consulta
  or: (f: string) => Consulta
  order: (c: string, o: { ascending: boolean }) => Consulta
  range: (a: number, b: number) => Consulta
}

/** Aplica filtros, orden (más recientes primero) y página a una consulta. */
export function aplicarFiltros(consulta: Consulta, f: Filtros, conPagina = true): Consulta {
  let q = consulta
  if (f.programa) q = q.eq('programa', f.programa)
  if (f.estado) q = q.eq('estado', f.estado)
  const t = limpiarBusqueda(f.q)
  if (t) q = q.or(`nombre.ilike.%${t}%,notas.ilike.%${t}%`)
  q = q.order('created_at', { ascending: false })
  return conPagina ? q.range((f.pagina - 1) * POR_PAGINA, f.pagina * POR_PAGINA - 1) : q
}

export function extracto(notas: string | null, max = 80): string {
  const t = (notas ?? '').replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t
}

export type Edicion = { estado?: string; notas?: string; proximo_recordatorio?: string }

const CAMPOS_ADMIN = {
  estado: uno(ESTADOS),
  notas: CANDIDATO.notas,
  proximo_recordatorio: CANDIDATO.proximo_recordatorio,
}

/** Valida lo que administración puede cambiar. Vacío en notas/recordatorio = quitarlo. */
export function validarEdicion(entrada: unknown): { datos: Record<string, string | null> } | { error: string } {
  const v = validarCampos(CAMPOS_ADMIN, entrada)
  if ('error' in v) return v
  const d = v.datos as Record<string, string>
  if (Object.keys(d).length === 0) return { error: 'No hay nada que guardar.' }
  if (d.proximo_recordatorio && !esFechaValida(d.proximo_recordatorio)) return { error: 'El recordatorio debe ser una fecha AAAA-MM-DD.' }
  return { datos: Object.fromEntries(Object.entries(d).map(([k, x]) => [k, x === '' ? null : x])) }
}
