import { describe, expect, it } from 'vitest'
import { cadaDias, proximaTrasCambio, sumarDias, validarFuente } from '../radar'

describe('frecuencias del radar', () => {
  it('acepta 1, 2 y 3 días; rechaza 0, negativos y decimales', () => {
    const base = { url_oficial: 'https://ejemplo.org', pais_code: 'AR' }
    for (const n of [1, 2, 3]) expect(validarFuente({ ...base, frecuencia_dias: n })).toHaveProperty('datos')
    for (const n of [0, -1, 1.5]) expect(validarFuente({ ...base, frecuencia_dias: n })).toHaveProperty('error')
    expect(validarFuente({ frecuencia_dias: 1 }, true)).toHaveProperty('datos')
    expect(validarFuente({ frecuencia_dias: 0 }, true)).toHaveProperty('error')
  })

  it('la próxima revisión es la fecha de revisión más la frecuencia (cambios de mes y año incluidos)', () => {
    expect(sumarDias('2026-12-26', 1)).toBe('2026-12-27')
    expect(sumarDias('2026-12-26', 2)).toBe('2026-12-28')
    expect(sumarDias('2026-12-26', 3)).toBe('2026-12-29')
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('una fuente diaria revisada hoy está vencida mañana y no hoy', () => {
    const proxima = sumarDias('2026-12-26', 1)
    expect(proxima <= '2026-12-26').toBe(false)
    expect(proxima <= '2026-12-27').toBe(true)
  })

  it('al cambiar la frecuencia se recalcula desde la última revisión', () => {
    expect(proximaTrasCambio({ frecuencia_dias: 7, ultima_revision: '2026-12-26' }, 1)).toBe('2026-12-27')
    expect(proximaTrasCambio({ frecuencia_dias: 7, ultima_revision: '2026-12-26' }, 3)).toBe('2026-12-29')
    expect(proximaTrasCambio({ frecuencia_dias: 3, ultima_revision: '2026-12-26' }, 7)).toBe('2027-01-02')
    expect(proximaTrasCambio({ frecuencia_dias: 7, ultima_revision: '2026-12-26' }, 7)).toBeUndefined()
    expect(proximaTrasCambio({ frecuencia_dias: 7, ultima_revision: '2026-12-26' }, undefined)).toBeUndefined()
    expect(proximaTrasCambio({ frecuencia_dias: 7, ultima_revision: null }, 1)).toBeUndefined()
  })

  it('texto del panel', () => {
    expect(cadaDias(1)).toBe('cada día')
    expect(cadaDias(2)).toBe('cada 2 días')
  })
})
