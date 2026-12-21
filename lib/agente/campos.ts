/**
 * Descripción de los parámetros de una herramienta: de aquí salen el esquema
 * JSON que ve el agente, la validación en el servidor y el formulario de
 * «Editar y aprobar». No se admite ningún parámetro que no esté declarado.
 */

export type Campo = {
  tipo: 'texto' | 'entero' | 'booleano' | 'lista'
  req?: boolean
  max?: number
  min?: number
  opciones?: readonly string[]
  uuid?: boolean
  /** Solo lo pone el servidor y lo puede cambiar administración: el agente no. */
  soloAdmin?: boolean
  desc?: string
}

export type Campos = Record<string, Campo>

export const texto = (max: number, extra: Partial<Campo> = {}): Campo => ({ tipo: 'texto', max, ...extra })
export const req = (c: Campo): Campo => ({ ...c, req: true })
export const id: Campo = { tipo: 'texto', uuid: true, req: true, desc: 'Identificador (uuid).' }
export const uno = (opciones: readonly string[], extra: Partial<Campo> = {}): Campo => ({ tipo: 'texto', opciones, ...extra })
export const booleano: Campo = { tipo: 'booleano' }
export const entero = (min: number, max: number): Campo => ({ tipo: 'entero', min, max })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_LISTA = 200

export function esquemaJson(campos: Campos, extra: Campos = {}) {
  const properties: Record<string, unknown> = {}
  const required: string[] = []
  for (const [nombre, c] of Object.entries({ ...campos, ...extra })) {
    if (c.soloAdmin) continue
    const base = c.tipo === 'entero' ? { type: 'integer', minimum: c.min, maximum: c.max }
      : c.tipo === 'booleano' ? { type: 'boolean' }
      : c.tipo === 'lista' ? { type: 'array', items: { type: 'string', ...(c.uuid ? { format: 'uuid' } : {}) }, maxItems: MAX_LISTA }
      : { type: 'string', ...(c.max ? { maxLength: c.max } : {}), ...(c.opciones ? { enum: c.opciones } : {}), ...(c.uuid ? { format: 'uuid' } : {}) }
    properties[nombre] = c.desc ? { ...base, description: c.desc } : base
    if (c.req) required.push(nombre)
  }
  return { type: 'object', properties, required, additionalProperties: false }
}

export type Validacion = { datos: Record<string, unknown> } | { error: string }

/** `conAdmin`: la edición de administración puede tocar los campos `soloAdmin`. */
export function validarCampos(campos: Campos, entrada: unknown, conAdmin = false): Validacion {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return { error: 'Parámetros no válidos.' }
  const e = entrada as Record<string, unknown>
  for (const k of Object.keys(e)) {
    if (!Object.hasOwn(campos, k) || (campos[k].soloAdmin && !conAdmin)) return { error: `Parámetro no admitido: ${k.slice(0, 60)}.` }
  }
  const datos: Record<string, unknown> = {}
  for (const [k, c] of Object.entries(campos)) {
    let v = Object.hasOwn(e, k) ? e[k] : undefined
    if (v === null) v = undefined
    if (v === undefined || (v === '' && c.req)) {
      if (c.req && !(c.soloAdmin && !conAdmin)) return { error: `Falta «${k}».` }
      continue
    }
    if (c.tipo === 'booleano') {
      if (typeof v !== 'boolean') return { error: `«${k}» debe ser verdadero o falso.` }
    } else if (c.tipo === 'entero') {
      if (!Number.isInteger(v) || (c.min !== undefined && (v as number) < c.min) || (c.max !== undefined && (v as number) > c.max)) {
        return { error: `«${k}» debe ser un número entero entre ${c.min} y ${c.max}.` }
      }
    } else if (c.tipo === 'lista') {
      if (!Array.isArray(v) || v.length === 0 || v.length > MAX_LISTA || v.some(x => typeof x !== 'string' || (c.uuid && !UUID.test(x)))) {
        return { error: `«${k}» debe ser una lista de 1 a ${MAX_LISTA} identificadores.` }
      }
    } else {
      if (typeof v !== 'string') return { error: `«${k}» debe ser texto.` }
      if (c.max && v.length > c.max) return { error: `«${k}» no puede pasar de ${c.max} caracteres.` }
      if (c.opciones && v !== '' && !c.opciones.includes(v)) return { error: `«${k}» debe ser uno de: ${c.opciones.join(', ')}.` }
      if (c.uuid && v !== '' && !UUID.test(v)) return { error: `«${k}» no es un identificador válido.` }
    }
    datos[k] = v
  }
  return { datos }
}
