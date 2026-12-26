import { describe, expect, it } from 'vitest'
import { esVersionNueva } from '../version'
import { GET } from '@/app/api/version/route'

describe('aviso de versión nueva del panel', () => {
  it('solo avisa si las dos versiones se conocen y son distintas', () => {
    expect(esVersionNueva('dpl_a', 'dpl_b')).toBe(true)
    expect(esVersionNueva('dpl_a', 'dpl_a')).toBe(false)
    expect(esVersionNueva(null, 'dpl_b')).toBe(false)
    expect(esVersionNueva('dpl_a', null)).toBe(false)
    expect(esVersionNueva(undefined, undefined)).toBe(false)
  })

  it('/api/version devuelve la versión publicada y no se guarda en caché', async () => {
    const antes = process.env.VERCEL_DEPLOYMENT_ID
    process.env.VERCEL_DEPLOYMENT_ID = 'dpl_prueba'
    try {
      const r = GET()
      expect(r.headers.get('Cache-Control')).toBe('no-store')
      expect(await r.json()).toEqual({ version: 'dpl_prueba' })
      delete process.env.VERCEL_DEPLOYMENT_ID
      expect(await GET().json()).toEqual({ version: null })
    } finally {
      if (antes === undefined) delete process.env.VERCEL_DEPLOYMENT_ID
      else process.env.VERCEL_DEPLOYMENT_ID = antes
    }
  })
})
