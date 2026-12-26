/** Para dejar constancia de lo que se cambió en una propuesta antes de aprobarla. */

const mostrar = (v: unknown) => {
  if (v === undefined || v === null || v === '') return '(vacío)'
  const t = Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'sí' : 'no') : String(v)
  return t.length > 80 ? `${t.slice(0, 77)}…` : t
}

/** «campo: antes → después» por cada campo que cambió, en el orden de la propuesta. */
export function cambiosEditados(antes: Record<string, unknown>, despues: Record<string, unknown>): string[] {
  const claves = [...new Set([...Object.keys(antes), ...Object.keys(despues)])]
  return claves
    .filter(k => JSON.stringify(antes[k] ?? null) !== JSON.stringify(despues[k] ?? null))
    .map(k => `${k.replaceAll('_', ' ')}: ${mostrar(antes[k])} → ${mostrar(despues[k])}`)
}

/** Línea que se añade al resultado de la propuesta, o '' si no se cambió nada. */
export function notaEdicion(antes: Record<string, unknown>, despues: Record<string, unknown> | undefined): string {
  if (!despues) return ''
  const c = cambiosEditados(antes, despues)
  return c.length ? `\nEditada en el panel antes de aprobar: ${c.join('; ')}.` : ''
}
