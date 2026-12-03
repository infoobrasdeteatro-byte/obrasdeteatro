import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import NavAutenticado from '@/components/NavAutenticado'
import Sidebar from '@/components/design-system/Sidebar'
import { leerAcceso } from '@/lib/admin/acceso'
import { HORA_PUBLICACION, fechaCanaria, loteDe, type Publicacion } from '@/lib/linkedin/publicaciones'
import GestionLinkedin from './GestionLinkedin'

export const metadata: Metadata = { title: 'LinkedIn | Administración | ObrasDeTeatro', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const COLUMNAS = 'id, lote, tipo, tema, titulo, texto, imagen_url, texto_alternativo, enlace_url, estado, fecha_prevista, aprobada_at, publicada_at, publicacion_url, error, intentos, created_at'

/**
 * Publicaciones de la página de LinkedIn: el lote semanal por revisar, lo
 * programado y el historial. Solo administración (la RLS solo le deja leer).
 */
export default async function AdminLinkedinPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login?next=/admin/linkedin')
  const { esAdmin } = await leerAcceso(supabase as unknown as SupabaseClient, user.id)
  if (!esAdmin) {
    return (
      <Marco>
        <div className="page-header"><h1 className="page-title">Acceso restringido</h1></div>
        <div className="obras-empty"><p className="obras-empty-text">Las publicaciones de LinkedIn son solo de administración.</p></div>
      </Marco>
    )
  }

  const { data, error } = await supabase.from('linkedin_publicaciones').select(COLUMNAS)
    .order('fecha_prevista', { ascending: false }).order('created_at', { ascending: false }).limit(60)
  const ahora = new Date()
  const lista = (data ?? []) as Publicacion[]

  return (
    <Marco>
      <div className="page-header">
        <div className="page-title-group">
          <h1 className="page-title">LinkedIn</h1>
          <span style={{ fontSize: '13px', color: 'var(--muted)' }}>
            Cada lunes se preparan 2 borradores. Solo se publica lo aprobado, el día previsto, hacia las {HORA_PUBLICACION} (hora canaria).
          </span>
        </div>
        <div className="admin-header-actions">
          <Link href="/admin" className="table-link">← Master Control</Link>
          <span className="status-pill status-pill--draft" style={{ fontFamily: 'var(--mono)', fontSize: '10px', letterSpacing: '0.04em' }}>ADMINISTRACIÓN</span>
        </div>
      </div>
      {error
        ? <div className="ds-alert-error">No se pudieron leer las publicaciones: {error.message}</div>
        : <GestionLinkedin publicaciones={lista} hoy={fechaCanaria(ahora)} lote={loteDe(ahora)} />}
    </Marco>
  )
}

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--off)', minHeight: '100vh' }}>
      <NavAutenticado />
      <div className="app-layout">
        <Sidebar />
        <main className="app-main">{children}</main>
      </div>
    </div>
  )
}
