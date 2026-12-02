import { describe, it, expect, vi, beforeEach } from 'vitest'

const estado = vi.hoisted(() => ({
  user: { id: 'mod-1' } as { id: string } | null,
  filas: [{ id: 'r-1', resuelta_at: '2026-12-02T10:00:00Z', espacio_id: 'e-1', profile_id: 'p-1' }] as Record<string, unknown>[],
  error: null as { message: string } | null,
  actualizado: null as Record<string, unknown> | null,
  perfil: { email: 'ana@x.es', nombre: 'Ana', nombre_artistico: null } as Record<string, unknown> | null,
  espacio: { nombre: 'Teatro Leal', slug: 'teatro-leal' } as Record<string, unknown> | null,
  envios: [] as { para: string; asunto: string }[],
  resultadoEnvio: { ok: true } as { ok: true } | { ok: false; error: string },
  revalidado: [] as string[],
}))

vi.mock('next/cache', () => ({
  revalidateTag: (t: string) => estado.revalidado.push(`tag:${t}`),
  revalidatePath: (p: string) => estado.revalidado.push(p),
}))
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: estado.user } }) },
    from: () => {
      const c = {
        update: (v: Record<string, unknown>) => { estado.actualizado = v; return c },
        eq: () => c,
        select: async () => ({ data: estado.error ? null : estado.filas, error: estado.error }),
      }
      return c
    },
  }),
}))
vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: () => ({
    from: (tabla: string) => {
      const c = { select: () => c, eq: () => c, maybeSingle: async () => ({ data: tabla === 'profiles' ? estado.perfil : estado.espacio }) }
      return c
    },
  }),
}))
vi.mock('@/lib/espacios/correo-responsable', async (original) => ({
  ...(await original<typeof import('@/lib/espacios/correo-responsable')>()),
  enviarCorreoResponsable: async (para: string, correo: { asunto: string }) => {
    estado.envios.push({ para, asunto: correo.asunto })
    return estado.resultadoEnvio
  },
}))

import { resolverReclamacion } from '../acciones'

beforeEach(() => {
  estado.user = { id: 'mod-1' }
  estado.error = null
  estado.actualizado = null
  estado.perfil = { email: 'ana@x.es', nombre: 'Ana', nombre_artistico: null }
  estado.envios = []
  estado.resultadoEnvio = { ok: true }
  estado.revalidado = []
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('resolverReclamacion', () => {
  it('aprobar: cambia el estado, refresca la ficha y avisa a la persona', async () => {
    const r = await resolverReclamacion('r-1', 'aprobada')
    expect(r).toEqual({ ok: true, resuelta_at: '2026-12-02T10:00:00Z', correo: 'enviado' })
    expect(estado.actualizado).toEqual({ estado: 'aprobada' })
    expect(estado.envios).toEqual([{ para: 'ana@x.es', asunto: 'Ya gestionas «Teatro Leal» en ObrasDeTeatro®' }])
    expect(estado.revalidado).toContain('tag:espacios')
  })

  it('rechazar: no envía nada', async () => {
    expect(await resolverReclamacion('r-1', 'rechazada')).toEqual({ ok: true, resuelta_at: '2026-12-02T10:00:00Z', correo: null })
    expect(estado.envios).toHaveLength(0)
  })

  it('si el correo falla, la aprobación queda hecha y se dice', async () => {
    estado.resultadoEnvio = { ok: false, error: 'Resend respondió 500' }
    expect(await resolverReclamacion('r-1', 'aprobada')).toMatchObject({ ok: true, correo: 'fallido' })
  })

  it('sin email de la persona, aprobada pero sin correo', async () => {
    estado.perfil = { email: null, nombre: 'Ana', nombre_artistico: null }
    expect(await resolverReclamacion('r-1', 'aprobada')).toMatchObject({ ok: true, correo: 'sin_email' })
    expect(estado.envios).toHaveLength(0)
  })

  it('sin sesión, sin permiso (RLS) o ya resuelta: error y sin correo', async () => {
    estado.user = null
    expect(await resolverReclamacion('r-1', 'aprobada')).toEqual({ error: 'Inicia sesión.' })
    estado.user = { id: 'mod-1' }
    estado.error = { message: 'permission denied' }
    expect(await resolverReclamacion('r-1', 'aprobada')).toEqual({ error: 'permission denied' })
    estado.error = null
    const filas = estado.filas
    estado.filas = []
    expect(await resolverReclamacion('r-1', 'aprobada')).toEqual({ error: 'Ya no estaba pendiente: recarga la página.' })
    estado.filas = filas
    expect(await resolverReclamacion('r-1', 'otro' as 'aprobada')).toEqual({ error: 'Estado no válido.' })
    expect(estado.envios).toHaveLength(0)
  })
})
