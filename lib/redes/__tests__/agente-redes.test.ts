import { describe, expect, it } from 'vitest'
import { baseFalsa } from '@/lib/agente/__tests__/falso'
import { DIRECTAS } from '@/lib/agente/directas'
import { LECTURAS } from '@/lib/agente/lectura'
import { validarCampos } from '@/lib/agente/campos'

const B = { red: 'instagram', formato: 'imagen', titulo: 'Prueba', texto: 'Hola #teatro', imagen_url: 'https://x.org/a.jpg' }

describe('Muse y las redes sociales', () => {
  it('crear_borrador_red guarda un borrador del agente y nada más (no publica)', async () => {
    const b = baseFalsa(() => ({ data: { id: 'n', estado: 'pendiente' } }))
    await DIRECTAS.crear_borrador_red.hacer(b.cliente, B)
    expect(b.escrituras()).toEqual([expect.objectContaining({ tabla: 'redes_publicaciones', accion: 'insert', valores: expect.objectContaining({ origen: 'agente', red: 'instagram', imagen_url: 'https://x.org/a.jpg' }) })])
    expect(JSON.stringify(b.escrituras())).not.toContain('publicando')
  })
  it('rechaza un borrador inválido sin escribir', async () => {
    const b = baseFalsa()
    await expect(DIRECTAS.crear_borrador_red.hacer(b.cliente, { ...B, imagen_url: 'http://x.org/a.jpg' })).rejects.toThrow('https')
    expect(b.escrituras()).toEqual([])
  })
  it('el agente no puede poner estado ni origen', () => {
    expect(validarCampos(DIRECTAS.crear_borrador_red.campos, { ...B, estado: 'publicada' })).toHaveProperty('error')
    expect(validarCampos(DIRECTAS.crear_borrador_red.campos, { ...B, origen: 'panel' })).toHaveProperty('error')
  })
  it('editar_borrador_red solo toca sus borradores por revisar', async () => {
    const b = baseFalsa(() => ({ data: null }))
    await expect(DIRECTAS.editar_borrador_red.hacer(b.cliente, { id: '11111111-1111-4111-8111-111111111111', ...B })).rejects.toThrow('por revisar')
    expect(b.operaciones[0].filtros).toEqual(expect.arrayContaining([['eq', 'estado', 'pendiente'], ['eq', 'origen', 'agente']]))
  })
  it('listar_publicaciones_red es solo lectura', async () => {
    const b = baseFalsa(() => ({ data: [], count: 0 }))
    await LECTURAS.listar_publicaciones_red.leer(b.cliente, { red: 'instagram' })
    expect(b.escrituras()).toEqual([])
  })
})
