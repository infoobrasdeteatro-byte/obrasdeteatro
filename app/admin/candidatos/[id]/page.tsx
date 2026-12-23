import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { leerAcceso } from '@/lib/admin/acceso'
import { Cabecera, Marco } from '../../tareas/comun'
import EditorCandidato from '../EditorCandidato'

export const metadata: Metadata = {
  title: 'Candidato | Administración | ObrasDeTeatro',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

type Fila = {
  id: string; nombre: string; programa: string; canal: string | null; contacto: string | null; fuente_url: string | null
  frase_reconocimiento: string | null; estado: string; colegas_traidos: number; proximo_recordatorio: string | null
  notas: string | null; historial: { campo: string; valor: unknown; at: string }[]; created_at: string; updated_at: string
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-ES', { timeZone: 'Atlantic/Canary', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default async function CandidatoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/auth/login?next=/admin/candidatos/${encodeURIComponent(id)}`)
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Esta página es de administración.</p></div>
      </Marco>
    )
  }
  if (!UUID.test(id)) notFound()
  const { data } = await (createServiceClient() as unknown as SupabaseClient).from('agente_candidatos').select('*').eq('id', id).maybeSingle()
  if (!data) notFound()
  const c = data as Fila
  const enlaceSeguro = c.fuente_url && /^https?:\/\//i.test(c.fuente_url) ? c.fuente_url : null

  const dato = (etiqueta: string, valor: React.ReactNode) => (
    <div><dt className="obras-stat-label">{etiqueta}</dt><dd style={{ fontSize: '14px', color: 'var(--text)', overflowWrap: 'anywhere' }}>{valor || '—'}</dd></div>
  )

  return (
    <Marco>
      <Cabecera titulo={c.nombre} subtitulo={`${c.programa} · ${c.estado.replaceAll('_', ' ')}`}>
        <Link href="/admin/candidatos" className="table-link">← Candidatos</Link>
      </Cabecera>

      <div className="account-card" style={{ marginBottom: '16px' }}>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          {dato('Nombre', c.nombre)}
          {dato('Programa', c.programa)}
          {dato('Canal', c.canal)}
          {dato('Contacto', c.contacto)}
          {dato('Fuente', enlaceSeguro && <a href={enlaceSeguro} target="_blank" rel="noopener noreferrer nofollow" className="table-link">{enlaceSeguro}</a>)}
          {dato('Colegas traídos', String(c.colegas_traidos))}
          {dato('Creado', fechaHora(c.created_at))}
          {dato('Última modificación', fechaHora(c.updated_at))}
        </dl>
        {c.frase_reconocimiento && <p style={{ marginTop: '16px', fontSize: '14px' }}><span className="obras-stat-label">Frase de reconocimiento</span><br />{c.frase_reconocimiento}</p>}
      </div>

      <EditorCandidato id={c.id} estado={c.estado} notas={c.notas ?? ''} recordatorio={c.proximo_recordatorio ?? ''} />

      <h2 className="obras-stat-label" style={{ margin: '28px 0 12px' }}>Historial de cambios</h2>
      <div className="account-card">
        {(c.historial ?? []).length === 0 ? <p style={{ fontSize: '13px', color: 'var(--muted)' }}>Sin cambios registrados.</p> : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {[...c.historial].reverse().map((h, i) => (
              <li key={i}>
                <span style={{ color: 'var(--muted)' }}>{fechaHora(h.at)}</span>{' · '}
                {h.campo === 'estado' && typeof h.valor === 'string' ? <>estado → <strong>{h.valor.replaceAll('_', ' ')}</strong></> : <>{h.campo.replaceAll('_', ' ')} modificado</>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Marco>
  )
}
