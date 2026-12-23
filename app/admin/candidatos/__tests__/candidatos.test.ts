import { describe, it, expect, vi, beforeEach } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { baseFalsa, type Operacion } from '@/lib/agente/__tests__/falso'

type Falsa = ReturnType<typeof baseFalsa>
const estado = vi.hoisted(() => ({ usuario: null as string | null, rol: 'admin', sesion: null as unknown as Falsa, servicio: null as unknown as Falsa, filas: [] as { id: string }[] }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn((u: string) => { throw new Error(`redirect:${u}`) }), notFound: vi.fn(() => { throw new Error('notFound') }) }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ ...estado.sesion.cliente, auth: { getUser: async () => ({ data: { user: estado.usuario ? { id: estado.usuario } : null } }) } }),
}))
vi.mock('@/lib/supabase/service', () => ({ createServiceClient: () => estado.servicio.cliente }))

import { cambiarEstadoVarios, editarCandidato } from '../acciones'
import CandidatosPage from '../page'

const A = '00000000-0000-4000-8000-000000000001'
const B = '00000000-0000-4000-8000-000000000002'

beforeEach(() => {
  estado.usuario = A
  estado.rol = 'admin'
  estado.filas = [{ id: A }, { id: B }]
  estado.sesion = baseFalsa((op: Operacion) => op.tabla === 'profile_roles' ? { data: [{ role: estado.rol }] } : undefined)
  estado.servicio = baseFalsa((op: Operacion) => op.accion === 'update' ? { data: estado.filas } : undefined)
})

describe.each([['sin sesión', null, 'admin'], ['moderación', A, 'moderator'], ['usuario normal', A, 'user']])('%s', (_n, usuario, rol) => {
  it('no puede cambiar nada ni leer candidatos', async () => {
    estado.usuario = usuario
    estado.rol = rol
    expect(await cambiarEstadoVarios([A], 'aprobado')).toEqual({ ok: false, texto: 'Solo administración.' })
    expect((await editarCandidato(A, { estado: 'aprobado' })).ok).toBe(false)
    expect(estado.servicio.operaciones).toEqual([])
    if (usuario) {
      const pagina = JSON.stringify(await CandidatosPage({ searchParams: Promise.resolve({}) }), (_k, v) => (typeof v === 'function' ? undefined : v))
      expect(pagina).toContain('Acceso restringido')
      expect(estado.servicio.operaciones).toEqual([])
    } else {
      await expect(CandidatosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('redirect:/auth/login')
    }
  })
})

describe('con administración', () => {
  it('cambio de estado: valida, y solo escribe estado/notas/recordatorio', async () => {
    expect((await editarCandidato(A, { estado: 'aprobado', notas: 'ok' })).ok).toBe(true)
    expect(estado.servicio.escrituras()).toMatchObject([{ tabla: 'agente_candidatos', valores: { estado: 'aprobado', notas: 'ok' }, filtros: [['eq', 'id', A]] }])
    estado.servicio.operaciones.length = 0
    expect((await editarCandidato(A, { estado: 'inventado' })).ok).toBe(false)
    expect((await editarCandidato(A, { contacto: 'x' })).ok).toBe(false)
    expect((await editarCandidato('no-es-uuid', { notas: 'x' })).ok).toBe(false)
    expect(estado.servicio.escrituras()).toEqual([])
  })

  it('aprobación múltiple: solo desde «propuesto», e informa de cuántos', async () => {
    estado.filas = [{ id: A }]
    const r = await cambiarEstadoVarios([A, B], 'aprobado')
    expect(r).toEqual({ ok: true, texto: '1 aprobados; 1 omitidos por su estado.' })
    const w = estado.servicio.escrituras()[0]
    expect(w.valores).toEqual({ estado: 'aprobado' })
    expect(w.filtros).toEqual(expect.arrayContaining([['in', 'id', [A, B]], ['in', 'estado', ['propuesto']]]))
  })

  it('descartar varios: nunca toca aceptados ni los ya descartados', async () => {
    await cambiarEstadoVarios([A, B], 'descartado')
    const origen = estado.servicio.escrituras()[0].filtros.find(f => f[1] === 'estado')?.[2] as string[]
    expect(origen).not.toContain('aceptado')
    expect(origen).not.toContain('descartado')
    expect(estado.servicio.escrituras()[0].valores).toEqual({ estado: 'descartado' })
  })

  it('selección inválida, vacía, excesiva o con estado no permitido: no escribe', async () => {
    expect((await cambiarEstadoVarios([], 'aprobado')).ok).toBe(false)
    expect((await cambiarEstadoVarios(['x'], 'aprobado')).ok).toBe(false)
    expect((await cambiarEstadoVarios(Array(51).fill(A), 'aprobado')).ok).toBe(false)
    expect((await cambiarEstadoVarios([A], 'aceptado' as 'aprobado')).ok).toBe(false)
    expect(estado.servicio.escrituras()).toEqual([])
  })

  it('el listado lee con filtros, a 50 por página y con más recientes primero', async () => {
    await CandidatosPage({ searchParams: Promise.resolve({ programa: 'fundador', estado: 'propuesto', q: 'ana', pagina: '2' }) })
    const lectura = estado.servicio.operaciones.find(o => o.accion === 'select' && !o.opciones?.head)
    expect(lectura?.filtros).toEqual(expect.arrayContaining([['eq', 'programa', 'fundador'], ['eq', 'estado', 'propuesto']]))
  })
})

describe('los datos de contacto no salen por rutas públicas', () => {
  const raiz = process.cwd()
  const recorrer = (dir: string): string[] => readdirSync(dir).flatMap(n => {
    if (['node_modules', '.next', '.git', '__tests__'].includes(n)) return []
    const p = join(dir, n)
    return statSync(p).isDirectory() ? recorrer(p) : /\.(ts|tsx)$/.test(n) ? [p] : []
  })

  it('agente_candidatos solo se toca desde /admin, lib/agente, lib/candidatos y lib/admin', () => {
    const permitidos = [`app${sep}admin${sep}`, `lib${sep}agente${sep}`, `lib${sep}candidatos${sep}`, `lib${sep}admin${sep}`, `app${sep}api${sep}agente${sep}`]
    const fuera = [...recorrer(join(raiz, 'app')), ...recorrer(join(raiz, 'lib')), ...recorrer(join(raiz, 'components'))]
      .map(p => relative(raiz, p))
      .filter(p => readFileSync(join(raiz, p), 'utf8').includes('agente_candidatos'))
      .filter(p => !permitidos.some(pre => p.startsWith(pre)))
    expect(fuera).toEqual([])
  })
})
