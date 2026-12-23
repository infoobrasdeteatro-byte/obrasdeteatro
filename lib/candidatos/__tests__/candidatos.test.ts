import { describe, it, expect } from 'vitest'
import { baseFalsa } from '@/lib/agente/__tests__/falso'
import { PROGRAMAS as DEL_AGENTE } from '@/lib/agente/directas'
import { PROGRAMAS } from '../catalogo'
import { aplicarFiltros, extracto, leerFiltros, limpiarBusqueda, POR_PAGINA, validarEdicion, type Consulta } from '../candidatos'

const consulta = (f: ReturnType<typeof leerFiltros>, conPagina = true) => {
  const b = baseFalsa()
  const q = b.cliente.from('agente_candidatos').select('id') as unknown as Consulta
  return { q: aplicarFiltros(q, f, conPagina), b }
}
const filtros = (b: ReturnType<typeof baseFalsa>) => b.operaciones[0]?.filtros ?? []

describe('leerFiltros', () => {
  it('solo admite valores del catálogo y páginas válidas', () => {
    expect(leerFiltros({ programa: 'embajador', estado: 'respondio', q: ' ana ', pagina: '3' })).toEqual({ programa: 'embajador', estado: 'respondio', q: 'ana', pagina: 3 })
    expect(leerFiltros({ programa: 'hacker', estado: 'x', pagina: '-4' })).toEqual({ programa: '', estado: '', q: '', pagina: 1 })
    expect(leerFiltros({ pagina: 'abc' }).pagina).toBe(1)
    expect(leerFiltros({ q: 'x'.repeat(500) }).q).toHaveLength(80)
  })
})

describe('aplicarFiltros', () => {
  it('por programa y por estado', async () => {
    const { q, b } = consulta(leerFiltros({ programa: 'fundador', estado: 'propuesto' }))
    await q
    expect(filtros(b)).toEqual(expect.arrayContaining([['eq', 'programa', 'fundador'], ['eq', 'estado', 'propuesto']]))
  })

  it('el buscador mira nombre y notas, y no deja pasar sintaxis de filtro', async () => {
    const { q, b } = consulta(leerFiltros({ q: 'ana,estado.eq.aprobado)' }))
    await q
    const or = filtros(b).find(x => x[0] === 'or')?.[1] as string
    expect(or).toBe('nombre.ilike.%ana estado.eq.aprobado%,notas.ilike.%ana estado.eq.aprobado%')
    expect(or).not.toMatch(/\)/)
    expect(limpiarBusqueda('a,b(c)*%\\"')).toBe('a b c')
  })

  it('sin filtros no añade ninguno', async () => {
    const { q, b } = consulta(leerFiltros({}))
    await q
    expect(filtros(b).filter(x => x[0] === 'eq' || x[0] === 'or')).toEqual([])
  })

  it('pagina de 50 en 50', () => {
    expect(POR_PAGINA).toBe(50)
  })
})

describe('extracto', () => {
  it('80 caracteres con puntos suspensivos y sin saltos de línea', () => {
    expect(extracto('a\n\nb')).toBe('a b')
    expect(extracto('x'.repeat(200))).toHaveLength(81)
    expect(extracto(null)).toBe('')
  })
})

describe('validarEdicion', () => {
  it('administración sí puede poner «aprobado»', () => {
    expect(validarEdicion({ estado: 'aprobado' })).toEqual({ datos: { estado: 'aprobado' } })
  })
  it('estado desconocido, campo no editable, fecha mala o nada que guardar: error', () => {
    expect(validarEdicion({ estado: 'ejecutado' })).toHaveProperty('error')
    expect(validarEdicion({ nombre: 'Otro' })).toHaveProperty('error')
    expect(validarEdicion({ contacto: 'x@y.es' })).toHaveProperty('error')
    expect(validarEdicion({ proximo_recordatorio: '2026-02-31' })).toHaveProperty('error')
    expect(validarEdicion({ proximo_recordatorio: 'mañana' })).toHaveProperty('error')
    expect(validarEdicion({})).toHaveProperty('error')
    expect(validarEdicion({ notas: 'x'.repeat(4001) })).toHaveProperty('error')
  })
  it('notas y recordatorio vacíos los quitan', () => {
    expect(validarEdicion({ notas: '', proximo_recordatorio: '' })).toEqual({ datos: { notas: null, proximo_recordatorio: null } })
    expect(validarEdicion({ proximo_recordatorio: '2027-01-15' })).toEqual({ datos: { proximo_recordatorio: '2027-01-15' } })
  })
})

describe('catálogo', () => {
  it('los programas son los mismos que valida el agente', () => {
    expect([...PROGRAMAS]).toEqual([...DEL_AGENTE])
  })
})
