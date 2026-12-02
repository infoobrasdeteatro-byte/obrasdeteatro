import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import type { PGlite } from '@electric-sql/pglite'
import type { SupabaseClient } from '@supabase/supabase-js'
import { baseConMigraciones, U1, type Resultado } from '@/lib/espacios/__tests__/pglite'
import {
  bajaParaCorreo, conPieDeBaja, crearTokenBajaCorreo, darDeBajaCorreo, perfilesDeBaja, verificarTokenBajaCorreo,
} from '../bajas'
import { correoEscalon, avisosPendientes } from '@/lib/elenco/correo'
import { correoEmbajador } from '@/lib/embajadores/correo'
import { correoConfirmacion } from '@/lib/avisos/confirmacion'
import { cuerpo as correoPerfil } from '@/lib/avisos/perfil-incompleto-envio'
import { correoAsignacion } from '@/lib/tareas/aviso'

const P = '00000000-0000-4000-8000-0000000000aa'

beforeEach(() => { vi.stubEnv('BAJAS_CORREO_SECRET', 'secreto-de-prueba') })
afterEach(() => { vi.unstubAllEnvs() })

describe('token de baja', () => {
  it('identifica perfil y tipo, y solo vale firmado con el secreto', () => {
    const t = crearTokenBajaCorreo(P, 'elenco')!
    expect(verificarTokenBajaCorreo(t)).toEqual({ profileId: P, tipo: 'elenco' })
    expect(verificarTokenBajaCorreo(t.slice(0, -2) + 'xx')).toBeNull()
    const [datos, firma] = t.split('.')
    const otroTipo = Buffer.from(`perfil_incompleto:${P}`).toString('base64url')
    expect(verificarTokenBajaCorreo(`${otroTipo}.${firma}`)).toBeNull()
    expect(verificarTokenBajaCorreo(`${datos}.${firma}.mas`)).toBeNull()
    vi.stubEnv('BAJAS_CORREO_SECRET', 'otro')
    expect(verificarTokenBajaCorreo(t)).toBeNull()
  })

  it('sin secreto no hay token ni baja en el correo; con el de las alertas, sí', () => {
    vi.stubEnv('BAJAS_CORREO_SECRET', '')
    vi.stubEnv('ALERTAS_CONVOCATORIAS_SECRET', '')
    expect(crearTokenBajaCorreo(P, 'elenco')).toBeNull()
    expect(bajaParaCorreo(P, 'elenco')).toBeNull()
    vi.stubEnv('ALERTAS_CONVOCATORIAS_SECRET', 'alertas')
    expect(bajaParaCorreo(P, 'elenco')).not.toBeNull()
  })

  it('cabeceras de baja de un clic y pie con enlace a la página (no a la API)', () => {
    const b = bajaParaCorreo(P, 'perfil_incompleto')!
    expect(b.headers['List-Unsubscribe']).toMatch(/^<https:\/\/www\.obrasdeteatro\.com\/api\/correo\/baja\?t=[^>]+>$/)
    expect(b.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    expect(b.html).toContain('https://www.obrasdeteatro.com/correo/baja?t=')
    expect(b.html).toContain('los recordatorios para completar tu perfil')
    expect(b.html).toContain('Los correos necesarios de tu cuenta te seguirán llegando')
    expect(conPieDeBaja('<html><body><p>x</p></body></html>', b)).toMatch(/<p>x<\/p><div style=.*Darte de baja.*<\/div><\/body><\/html>$/)
  })
})

describe('apuntar la baja', () => {
  const servicio = (error: { message: string } | null = null) => {
    const llamadas: unknown[] = []
    return { llamadas, s: { from: () => ({ upsert: async (fila: unknown, op: unknown) => { llamadas.push([fila, op]); return { error } } }) } as unknown as SupabaseClient }
  }

  it('token válido: apunta perfil y tipo, sin duplicar', async () => {
    const { s, llamadas } = servicio()
    expect(await darDeBajaCorreo(s, crearTokenBajaCorreo(P, 'embajadores'))).toEqual({ estado: 'hecha', tipo: 'embajadores' })
    expect(llamadas).toEqual([[{ profile_id: P, tipo: 'embajadores' }, { onConflict: 'profile_id,tipo', ignoreDuplicates: true }]])
  })

  it('token inválido: no escribe nada', async () => {
    const { s, llamadas } = servicio()
    expect(await darDeBajaCorreo(s, 'falso.token')).toEqual({ estado: 'token_invalido' })
    expect(llamadas).toHaveLength(0)
  })

  it('si la base falla, error (y la lectura de bajas lanza: mejor no enviar)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await darDeBajaCorreo(servicio({ message: 'x' }).s, crearTokenBajaCorreo(P, 'elenco'))).toEqual({ estado: 'error' })
    const roto = { from: () => ({ select: () => ({ eq: async () => ({ data: null, error: { message: 'no existe' } }) }) }) } as unknown as SupabaseClient
    await expect(perfilesDeBaja(roto, 'elenco')).rejects.toThrow(/bajas/)
  })
})

describe('los recordatorios llevan Reply-To y baja; quien se dio de baja no los recibe', () => {
  it('Elenco, Embajadores, confirmar cuenta y perfil incompleto', () => {
    const elenco = correoEscalon({ recompensaId: 'r', profileId: P, para: 'a@b.es', nombre: 'Ana', numero: 1, tipo: 'persona', escalon: 10, puntos: 11 })
    const emb = correoEmbajador({ recompensaId: 'r', profileId: P, para: 'a@b.es', nombre: 'Ana', genero: 'f', escalon: 5, puntos: 6, hasta: null })
    const conf = correoConfirmacion({ profileId: P, para: 'a@b.es', nombre: 'Ana' })
    const perfil = correoPerfil({ profileId: P, para: 'a@b.es', nombre: 'Ana', tipo: 'actor', faltas: ['foto'] })
    for (const c of [elenco, emb, conf, perfil]) {
      expect(c.reply_to).toBe('hola@obrasdeteatro.com')
      expect(c.headers?.['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
      expect(c.html).toContain('/correo/baja?t=')
      expect(c.text).toContain('/correo/baja?t=')
    }
    const tipos = [elenco, emb, conf, perfil].map(c => verificarTokenBajaCorreo(decodeURIComponent(/t=([^>]+)>/.exec(c.headers!['List-Unsubscribe'])![1]))?.tipo)
    expect(tipos).toEqual(['elenco', 'embajadores', 'confirmar_cuenta', 'perfil_incompleto'])
  })

  it('el aviso de tarea (interno) lleva Reply-To pero no baja', () => {
    const prioridad = 'normal' as Parameters<typeof correoAsignacion>[0]['prioridad']
    const c = correoAsignacion({ para: 'a@b.es', nombre: 'Ana', tareaId: 't', titulo: 'x', prioridad, fechaLimite: null })
    expect(c.reply_to).toBe('hola@obrasdeteatro.com')
    expect(c).not.toHaveProperty('headers')
  })

  it('Elenco: el fundador dado de baja no entra en los avisos pendientes', async () => {
    const PERFIL_BAJA = '00000000-0000-4000-8000-0000000000bb'
    const tablas: Record<string, unknown[]> = {
      elenco_recompensas: [{ id: 'r1', fundador_id: 'f1', escalon: 10, puntos: 11 }, { id: 'r2', fundador_id: 'f2', escalon: 10, puntos: 10 }],
      elenco_fundadores: [{ id: 'f1', numero: 1, tipo: 'persona', aceptada_por: P }, { id: 'f2', numero: 2, tipo: 'persona', aceptada_por: PERFIL_BAJA }],
      profiles: [{ id: P, email: 'a@b.es', nombre: 'Ana', nombre_artistico: null }, { id: PERFIL_BAJA, email: 'c@d.es', nombre: 'Carla', nombre_artistico: null }],
      correos_bajas: [{ profile_id: PERFIL_BAJA }],
    }
    const s = {
      from: (t: string) => {
        const r = { data: tablas[t], error: null }
        const c: Record<string, unknown> = {}
        for (const m of ['select', 'is', 'order', 'in', 'eq', 'limit']) c[m] = () => c
        c.then = (ok: (v: unknown) => unknown) => Promise.resolve(r).then(ok)
        return c
      },
    } as unknown as SupabaseClient
    const avisos = await avisosPendientes(s)
    expect(avisos.map(a => a.profileId)).toEqual([P])
  })
})

describe('todos los envíos que salen de no-reply@ llevan Reply-To', () => {
  it('ningún archivo envía desde no-reply sin reply_to', () => {
    const raiz = path.resolve(__dirname, '../../..')
    const archivos: string[] = []
    const recorrer = (d: string) => {
      for (const n of readdirSync(d)) {
        const f = path.join(d, n)
        if (n === 'node_modules' || n.startsWith('.') || n === '__tests__') continue
        if (statSync(f).isDirectory()) recorrer(f)
        else if (/\.(ts|tsx)$/.test(n)) archivos.push(f)
      }
    }
    recorrer(path.join(raiz, 'lib')); recorrer(path.join(raiz, 'app'))
    const sinRespuesta = archivos.filter(f => {
      const c = readFileSync(f, 'utf8')
      const envia = c.includes('api.resend.com/emails')
      const desdeNoReply = /no-reply@obrasdeteatro\.com|from:\s*REMITENTE[,\s]|REMITENTE_(ELENCO|EMBAJADORES|TAREAS)/.test(c)
      return envia && desdeNoReply && !/reply_to/.test(c)
    }).map(f => path.relative(raiz, f))
    expect(sinRespuesta).toEqual([])
  })
})

describe('migración 20261203090000_correos_bajas (PostgreSQL real)', () => {
  let db: PGlite
  let como: (rol: 'anon' | 'authenticated', uid: string | null, sql: string) => Promise<Resultado>
  beforeAll(async () => {
    ({ db, como } = await baseConMigraciones([]))
    await db.exec(readFileSync(path.resolve(__dirname, '../../../supabase/migrations/20261203090000_correos_bajas.sql'), 'utf8'))
  }, 60_000)

  it('una baja por perfil y tipo, solo los cuatro tipos y de perfiles que existen', async () => {
    await db.exec(`insert into correos_bajas (profile_id, tipo) values ('${U1}', 'elenco'), ('${U1}', 'perfil_incompleto')`)
    await expect(db.exec(`insert into correos_bajas (profile_id, tipo) values ('${U1}', 'elenco')`)).rejects.toThrow(/duplicate|unique/)
    await expect(db.exec(`insert into correos_bajas (profile_id, tipo) values ('${U1}', 'confirmacion_registro')`)).rejects.toThrow(/check/)
    await expect(db.exec(`insert into correos_bajas (profile_id, tipo) values ('${P}', 'elenco')`)).rejects.toThrow(/foreign key/)
  })

  it('anon y usuarios no pueden leerla ni escribirla', async () => {
    expect((await como('anon', null, 'select * from correos_bajas')).error).toMatch(/permission denied/)
    expect((await como('authenticated', U1, 'select * from correos_bajas')).error).toMatch(/permission denied/)
    expect((await como('authenticated', U1, `insert into correos_bajas (profile_id, tipo) values ('${U1}', 'embajadores')`)).error).toMatch(/permission denied/)
  })
})
