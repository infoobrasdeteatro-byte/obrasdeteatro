/** Supabase de mentira: guarda cada escritura y responde lo que diga `responder`. */

import type { SupabaseClient } from '@supabase/supabase-js'

export type Operacion = {
  tabla: string
  accion: 'select' | 'insert' | 'update' | 'upsert' | 'delete' | 'rpc'
  valores?: unknown
  filtros: [string, string, unknown][]
  opciones?: { head?: boolean }
  unica?: boolean
}
export type Respuesta = { data?: unknown; error?: { message: string } | null; count?: number | null }

export function baseFalsa(responder: (op: Operacion) => Respuesta | undefined = () => undefined) {
  const operaciones: Operacion[] = []
  const consulta = (tabla: string) => {
    const op: Operacion = { tabla, accion: 'select', filtros: [] }
    let registrada = false
    const resolver = () => {
      if (!registrada) { operaciones.push(op); registrada = true }
      return { data: null, error: null, count: 0, ...responder(op) }
    }
    const q: Record<string, unknown> = new Proxy({}, {
      get(_t, p: string) {
        if (p === 'then') return (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve().then(resolver).then(ok, ko)
        return (...args: unknown[]) => {
          if (p === 'insert' || p === 'update' || p === 'upsert' || p === 'delete') { op.accion = p; op.valores = args[0] }
          else if (p === 'select') { if (args[1]) op.opciones = args[1] as { head?: boolean } }
          else if (p === 'single' || p === 'maybeSingle') op.unica = true
          else if (['eq', 'neq', 'in', 'is', 'gte', 'gt', 'lt', 'lte', 'ilike', 'like', 'or'].includes(p)) op.filtros.push([p, args[0] as string, args[1]])
          return q
        }
      },
    }) as Record<string, unknown>
    return q
  }
  const cliente = {
    from: consulta,
    rpc: (nombre: string, valores: unknown) => {
      operaciones.push({ tabla: nombre, accion: 'rpc', valores, filtros: [] })
      return Promise.resolve({ data: null, error: null })
    },
  } as unknown as SupabaseClient
  return { cliente, operaciones, escrituras: () => operaciones.filter(o => o.accion !== 'select') }
}
