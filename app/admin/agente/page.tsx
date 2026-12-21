import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { Cabecera, Marco } from '../tareas/comun'
import GestionLlaves, { type FilaLlave } from './GestionLlaves'

export const metadata: Metadata = {
  title: 'Agente | Administración | ObrasDeTeatro',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

const fecha = (iso: string | null) => iso
  ? new Date(iso).toLocaleString('es-ES', { timeZone: 'Atlantic/Canary', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : 'nunca'

/** Llaves del agente, su actividad y el registro de captación. Solo administración. */
export default async function AgentePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin/agente')
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Esta página es de administración.</p></div>
      </Marco>
    )
  }

  const s = createServiceClient() as unknown as SupabaseClient
  const [llaves, registro, candidatos] = await Promise.all([
    s.from('agente_llaves').select('id, nombre, prefijo, creada_at, caduca_at, revocada_at, ultimo_uso_at').order('creada_at', { ascending: false }).limit(20),
    s.from('agente_registro').select('id, herramienta, parametros, resultado, ip, at').order('at', { ascending: false }).limit(200),
    s.from('agente_candidatos').select('id, nombre, programa, canal, contacto, fuente_url, estado, proximo_recordatorio, updated_at').order('updated_at', { ascending: false }).limit(200),
  ])

  type L = { id: string; nombre: string; prefijo: string; creada_at: string; caduca_at: string; revocada_at: string | null; ultimo_uso_at: string | null }
  const ahora = Date.now()
  const filas: FilaLlave[] = ((llaves.data ?? []) as L[]).map(l => ({
    id: l.id, nombre: l.nombre, prefijo: l.prefijo,
    estado: l.revocada_at ? 'Revocada' : Date.parse(l.caduca_at) <= ahora ? 'Caducada' : 'Activa',
    creada: fecha(l.creada_at), caduca: fecha(l.caduca_at), ultimoUso: fecha(l.ultimo_uso_at),
  }))
  const registros = (registro.data ?? []) as { id: number; herramienta: string; parametros: string | null; resultado: string; ip: string | null; at: string }[]
  const lista = (candidatos.data ?? []) as { id: string; nombre: string; programa: string; canal: string | null; contacto: string | null; fuente_url: string | null; estado: string; proximo_recordatorio: string | null }[]

  const titulo = (t: string) => <h2 className="obras-stat-label" style={{ margin: '28px 0 12px' }}>{t}</h2>
  const celda: React.CSSProperties = { padding: '8px 10px', borderTop: '1px solid var(--border)', textAlign: 'left', verticalAlign: 'top', overflowWrap: 'anywhere' }
  const tabla: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', fontSize: '12px' }

  return (
    <Marco>
      <Cabecera titulo="Agente" subtitulo="Llaves de acceso, actividad y registro de captación. El agente lee y propone; nada con efecto se ejecuta sin tu aprobación." />

      {llaves.error && <div className="ds-alert-error">No se pudieron leer las tablas del agente. ¿Está ejecutada la migración?</div>}

      {titulo('Llaves')}
      <GestionLlaves llaves={filas} />

      {titulo('Actividad del agente (últimas 200 llamadas)')}
      <div className="account-card" style={{ padding: 0, overflowX: 'auto' }}>
        {registros.length === 0 ? <p style={{ padding: '18px 20px', fontSize: '13px', color: 'var(--muted)' }}>Sin llamadas todavía.</p> : (
          <table style={tabla}>
            <thead><tr>{['Cuándo', 'Herramienta', 'Parámetros', 'Resultado', 'IP'].map(h => <th key={h} style={celda}>{h}</th>)}</tr></thead>
            <tbody>
              {registros.map(r => (
                <tr key={r.id}>
                  <td style={celda}>{fecha(r.at)}</td><td style={celda}>{r.herramienta}</td><td style={celda}>{r.parametros ?? '—'}</td>
                  <td style={celda}>{r.resultado}</td><td style={celda}>{r.ip ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {titulo('Registro de captación')}
      <div className="account-card" style={{ padding: 0, overflowX: 'auto' }}>
        {lista.length === 0 ? <p style={{ padding: '18px 20px', fontSize: '13px', color: 'var(--muted)' }}>Sin candidatos todavía.</p> : (
          <table style={tabla}>
            <thead><tr>{['Nombre', 'Programa', 'Contacto', 'Estado', 'Próximo recordatorio'].map(h => <th key={h} style={celda}>{h}</th>)}</tr></thead>
            <tbody>
              {lista.map(c => (
                <tr key={c.id}>
                  <td style={celda}>
                    {c.fuente_url && /^https?:\/\//i.test(c.fuente_url)
                      ? <a href={c.fuente_url} target="_blank" rel="noopener noreferrer nofollow" className="table-link">{c.nombre}</a>
                      : c.nombre}
                  </td>
                  <td style={celda}>{c.programa}</td>
                  <td style={celda}>{[c.canal, c.contacto].filter(Boolean).join(' · ') || '—'}</td>
                  <td style={celda}>{c.estado.replaceAll('_', ' ')}</td>
                  <td style={celda}>{c.proximo_recordatorio ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Marco>
  )
}
